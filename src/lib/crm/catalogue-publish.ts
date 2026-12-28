/**
 * "Make it live on website": writes the catalogue files to the repository on GitHub as one commit.
 * Vercel builds every commit, so the website (and the CRM) update a few minutes later; if a build
 * fails, the previous version stays live. Needs GITHUB_TOKEN: a fine-grained token for this
 * repository only, with "Contents: Read and write" permission. The repository and branch come from
 * GITHUB_REPO / GITHUB_BRANCH, or from the details Vercel provides for the deployment.
 */

type Env = Record<string, string | undefined>;
type Fetch = typeof fetch;

export interface PublishConfig {
  token: string;
  repo: string;
  branch: string;
  api: string;
  /** The commit this deployment was built from (Vercel), to spot catalogue edits made elsewhere. */
  deployedSha?: string;
}

export const CATALOGUE_DIR = "content/catalog";

export function publishConfig(env: Env = process.env): PublishConfig | undefined {
  const token = env.GITHUB_TOKEN?.trim();
  const repo =
    env.GITHUB_REPO?.trim() ||
    (env.VERCEL_GIT_REPO_OWNER && env.VERCEL_GIT_REPO_SLUG
      ? `${env.VERCEL_GIT_REPO_OWNER}/${env.VERCEL_GIT_REPO_SLUG}`
      : "");
  if (!token || !repo) return undefined;
  return {
    token,
    repo,
    branch: env.GITHUB_BRANCH?.trim() || "master",
    api: (env.GITHUB_API_URL?.trim() || "https://api.github.com").replace(/\/+$/, ""),
    deployedSha: env.VERCEL_GIT_COMMIT_SHA?.trim() || undefined,
  };
}

export class PublishError extends Error {}

async function call<T>(
  config: PublishConfig,
  fetchImpl: Fetch,
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const response = await fetchImpl(`${config.api}/repos/${config.repo}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${config.token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "exinovia-crm",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  if (!response.ok) {
    const status = response.status;
    if (status === 401 || status === 403)
      throw new PublishError(
        "GitHub refused the access key (GITHUB_TOKEN). Check that it has not expired and allows “Contents: Read and write” on this repository.",
      );
    if (status === 404)
      throw new PublishError(
        "GitHub could not find the repository or branch. Check GITHUB_TOKEN and GITHUB_REPO.",
      );
    if (status === 409 || status === 422) throw new ConflictError(`GitHub answered ${status}.`);
    throw new PublishError(`GitHub did not respond as expected (${status}). Try again shortly.`);
  }
  return (await response.json()) as T;
}

class ConflictError extends PublishError {}

/**
 * True when catalogue files changed on GitHub after the commit this deployment was built from: a
 * publish still building, or an edit made outside the CRM. Publishing then would overwrite them.
 */
export async function catalogueChangedSince(
  config: PublishConfig,
  headSha: string,
  fetchImpl: Fetch = fetch,
  ownShas: string[] = [],
): Promise<boolean> {
  if (!config.deployedSha || config.deployedSha === headSha) return false;
  const inCatalogue = (files: { filename: string }[] | undefined) =>
    (files ?? []).some((f) => f.filename.startsWith(`${CATALOGUE_DIR}/`));
  const result = await call<{ files?: { filename: string }[]; commits?: { sha: string }[] }>(
    config,
    fetchImpl,
    "GET",
    `/compare/${config.deployedSha}...${headSha}`,
  );
  if (!inCatalogue(result.files)) return false;
  // Earlier publishes from the CRM (for example one whose build failed) are part of the drafts
  // being published now; only catalogue edits made elsewhere count.
  for (const commit of result.commits ?? []) {
    if (ownShas.includes(commit.sha)) continue;
    const detail = await call<{ files?: { filename: string }[] }>(
      config,
      fetchImpl,
      "GET",
      `/commits/${commit.sha}`,
    );
    if (inCatalogue(detail.files)) return true;
  }
  return false;
}

export interface CommitResult {
  sha: string;
}

/**
 * Commits `files` (path under content/catalog → content, or null to delete) on top of the branch.
 * Files whose content is unchanged are left out; nothing is committed when nothing changed.
 */
export async function commitCatalogue(
  config: PublishConfig,
  files: Record<string, string | null>,
  message: string,
  fetchImpl: Fetch = fetch,
  ownShas: string[] = [],
): Promise<CommitResult | undefined> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await commitOnce(config, files, message, fetchImpl, ownShas);
    } catch (error) {
      // The branch moved between reading and updating it (another commit landed): start again.
      if (error instanceof ConflictError && attempt < 2) continue;
      if (error instanceof ConflictError)
        throw new PublishError("GitHub kept rejecting the update. Try again in a minute.");
      throw error;
    }
  }
}

async function commitOnce(
  config: PublishConfig,
  files: Record<string, string | null>,
  message: string,
  fetchImpl: Fetch,
  ownShas: string[],
): Promise<CommitResult | undefined> {
  const ref = await call<{ object: { sha: string } }>(
    config,
    fetchImpl,
    "GET",
    `/git/ref/heads/${config.branch}`,
  );
  const head = ref.object.sha;
  if (await catalogueChangedSince(config, head, fetchImpl, ownShas))
    throw new PublishError(
      "The website catalogue changed since this CRM version was built (an update is probably still going live). Wait a few minutes, reload this page and try again. Your drafts are kept.",
    );
  const commit = await call<{ tree: { sha: string } }>(
    config,
    fetchImpl,
    "GET",
    `/git/commits/${head}`,
  );
  const tree = await call<{ tree: { path: string; sha: string; type: string }[] }>(
    config,
    fetchImpl,
    "GET",
    `/git/trees/${commit.tree.sha}?recursive=1`,
  );
  const existing = new Map(
    tree.tree.filter((t) => t.type === "blob").map((t) => [t.path, t.sha] as const),
  );

  const entries: {
    path: string;
    mode: "100644";
    type: "blob";
    sha?: string | null;
    content?: string;
  }[] = [];
  for (const [name, content] of Object.entries(files)) {
    const path = `${CATALOGUE_DIR}/${name}`;
    const current = existing.get(path);
    if (content === null) {
      if (current) entries.push({ path, mode: "100644", type: "blob", sha: null });
      continue;
    }
    if (current && current === (await gitBlobSha(content))) continue;
    entries.push({ path, mode: "100644", type: "blob", content });
  }
  if (entries.length === 0) return undefined;

  const newTree = await call<{ sha: string }>(config, fetchImpl, "POST", "/git/trees", {
    base_tree: commit.tree.sha,
    tree: entries,
  });
  const created = await call<{ sha: string }>(config, fetchImpl, "POST", "/git/commits", {
    message,
    tree: newTree.sha,
    parents: [head],
  });
  await call(config, fetchImpl, "PATCH", `/git/refs/heads/${config.branch}`, {
    sha: created.sha,
    force: false,
  });
  return { sha: created.sha };
}

/** Git's id for file content ("blob <size>\0<content>", SHA-1), to skip unchanged files. */
export async function gitBlobSha(content: string): Promise<string> {
  const bytes = new TextEncoder().encode(content);
  const header = new TextEncoder().encode(`blob ${bytes.length}\0`);
  const all = new Uint8Array(header.length + bytes.length);
  all.set(header);
  all.set(bytes, header.length);
  const digest = await crypto.subtle.digest("SHA-1", all);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Whether the website build for a commit has finished: Vercel reports each project's build as a
 * commit status. "failure" when any failed, "success" when all succeeded, otherwise "pending".
 */
export async function buildStatus(
  config: PublishConfig,
  sha: string,
  fetchImpl: Fetch = fetch,
): Promise<"pending" | "success" | "failure"> {
  const result = await call<{ state: string; statuses: { state: string }[] }>(
    config,
    fetchImpl,
    "GET",
    `/commits/${sha}/status`,
  );
  if (result.statuses.length === 0) return "pending";
  if (result.statuses.some((s) => s.state === "failure" || s.state === "error")) return "failure";
  return result.state === "success" ? "success" : "pending";
}
