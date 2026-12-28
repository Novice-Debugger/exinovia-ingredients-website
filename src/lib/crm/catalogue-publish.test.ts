import { describe, expect, it } from "vitest";
import {
  buildStatus,
  commitCatalogue,
  gitBlobSha,
  publishConfig,
  PublishError,
  type PublishConfig,
} from "./catalogue-publish";

const config: PublishConfig = {
  token: "t",
  repo: "owner/repo",
  branch: "master",
  api: "https://gh.test",
  deployedSha: "deployed",
};

/** A fake GitHub answering the calls a publish makes, recording what was sent. */
function fakeGitHub(
  options: {
    head?: string;
    existing?: Record<string, string>;
    compareFiles?: string[];
    commits?: Record<string, string[]>;
    refStatus?: number[];
  } = {},
) {
  const calls: { method: string; path: string; body?: unknown }[] = [];
  const refStatus = [...(options.refStatus ?? [])];
  const fetchImpl = (async (url: string, init: RequestInit) => {
    const path = url.replace("https://gh.test/repos/owner/repo", "");
    const method = init.method ?? "GET";
    const body = init.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ method, path, body });
    const ok = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status });
    if (path === "/git/ref/heads/master")
      return ok({ object: { sha: options.head ?? "deployed" } });
    if (path.startsWith("/compare/"))
      return ok({
        files: (options.compareFiles ?? []).map((filename) => ({ filename })),
        commits: Object.keys(options.commits ?? {}).map((sha) => ({ sha })),
      });
    if (path.startsWith("/commits/") && path.endsWith("/status"))
      return ok({ state: "success", statuses: [{ state: "success" }] });
    if (path.startsWith("/commits/"))
      return ok({
        files: (options.commits?.[path.slice(9)] ?? []).map((filename) => ({ filename })),
      });
    if (path.startsWith("/git/commits/") && method === "GET") return ok({ tree: { sha: "tree0" } });
    if (path.startsWith("/git/trees/"))
      return ok({
        tree: await Promise.all(
          Object.entries(options.existing ?? {}).map(async ([p, c]) => ({
            path: `content/catalog/${p}`,
            type: "blob",
            sha: await gitBlobSha(c),
          })),
        ),
      });
    if (path === "/git/trees") return ok({ sha: "tree1" });
    if (path === "/git/commits") return ok({ sha: "new-commit" });
    if (path === "/git/refs/heads/master") return ok({}, refStatus.shift() ?? 200);
    return ok({ message: "unexpected" }, 500);
  }) as typeof fetch;
  return { fetchImpl, calls };
}

describe("publishing the catalogue", () => {
  it("needs a token and a repository", () => {
    expect(publishConfig({})).toBeUndefined();
    expect(
      publishConfig({ GITHUB_TOKEN: "x", VERCEL_GIT_REPO_OWNER: "o", VERCEL_GIT_REPO_SLUG: "r" }),
    ).toMatchObject({ repo: "o/r", branch: "master" });
  });

  it("commits only the files that changed, and deletes removed ones", async () => {
    const gh = fakeGitHub({ existing: { "a.json": "same\n", "products/gone.json": "x" } });
    const result = await commitCatalogue(
      config,
      { "a.json": "same\n", "b.json": "new\n", "products/gone.json": null },
      "msg",
      gh.fetchImpl,
    );
    expect(result).toEqual({ sha: "new-commit" });
    const tree = gh.calls.find((c) => c.path === "/git/trees")!.body as { tree: unknown[] };
    expect(tree.tree).toEqual([
      { path: "content/catalog/b.json", mode: "100644", type: "blob", content: "new\n" },
      { path: "content/catalog/products/gone.json", mode: "100644", type: "blob", sha: null },
    ]);
    expect(gh.calls.at(-1)).toMatchObject({
      method: "PATCH",
      body: { sha: "new-commit", force: false },
    });
  });

  it("commits nothing when nothing changed", async () => {
    const gh = fakeGitHub({ existing: { "a.json": "same\n" } });
    expect(
      await commitCatalogue(config, { "a.json": "same\n" }, "msg", gh.fetchImpl),
    ).toBeUndefined();
    expect(gh.calls.some((c) => c.path === "/git/commits" && c.method === "POST")).toBe(false);
  });

  it("refuses when the catalogue was edited outside the CRM since this version", async () => {
    const gh = fakeGitHub({
      head: "later",
      compareFiles: ["content/catalog/aliases.json"],
      commits: { other: ["content/catalog/aliases.json"] },
    });
    await expect(commitCatalogue(config, { "a.json": "x" }, "msg", gh.fetchImpl)).rejects.toThrow(
      PublishError,
    );
  });

  it("allows it when the only catalogue commits since are its own earlier publishes", async () => {
    const gh = fakeGitHub({
      head: "later",
      compareFiles: ["content/catalog/aliases.json", "src/x.ts"],
      commits: { mine: ["content/catalog/aliases.json"], code: ["src/x.ts"] },
    });
    expect(await commitCatalogue(config, { "a.json": "x" }, "msg", gh.fetchImpl, ["mine"])).toEqual(
      { sha: "new-commit" },
    );
  });

  it("starts again when the branch moved during the update", async () => {
    const gh = fakeGitHub({ refStatus: [422] });
    expect(await commitCatalogue(config, { "a.json": "x" }, "msg", gh.fetchImpl)).toEqual({
      sha: "new-commit",
    });
    expect(gh.calls.filter((c) => c.method === "PATCH")).toHaveLength(2);
  });

  it("matches git's blob ids", async () => {
    expect(await gitBlobSha("hello\n")).toBe("ce013625030ba8dba906f756967f9e9ca394464a");
  });

  it("reads the website build result", async () => {
    expect(await buildStatus(config, "abc", fakeGitHub().fetchImpl)).toBe("success");
  });
});
