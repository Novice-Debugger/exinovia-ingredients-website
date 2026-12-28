import type { FormState } from "@/components/admin/action-form";
import type { Db } from "@/lib/admin/db";
import { catalogueFiles, checkModel } from "@/lib/catalog/model";
import {
  finishPublish,
  listPublishes,
  loadDraft,
  recordPublish,
  summariseChanges,
  type CataloguePublish,
} from "./catalogue-draft";
import {
  buildStatus,
  commitCatalogue,
  publishConfig,
  PublishError,
  type PublishConfig,
} from "./catalogue-publish";

/** How long a publish may stay "building" before another one is allowed anyway. */
const STUCK_MINUTES = 20;

/**
 * "Make it live on website": checks the draft catalogue the way the website build will, then
 * commits it. Drafts stay until the new version is live (they are dropped automatically once the
 * catalogue this CRM runs matches them).
 */
export async function publishCatalogue(
  db: Db,
  actor: string,
  config: PublishConfig | undefined = publishConfig(),
  fetchImpl: typeof fetch = fetch,
): Promise<FormState & { problems?: string[] }> {
  if (!config)
    return {
      ok: false,
      message:
        "Publishing is not set up yet: GITHUB_TOKEN must be added in Vercel. Your drafts are saved.",
    };
  const publishes = await refreshPublishes(db, config, fetchImpl);
  const building = publishes.find((p) => p.status === "building");
  if (building)
    return {
      ok: false,
      message:
        "The last update is still going live (this takes a few minutes). Wait until it shows as live, then publish again.",
    };

  const draft = await loadDraft(db);
  if (draft.changes.length === 0) return { ok: false, message: "There are no changes to publish." };
  const problems = checkModel(draft.model);
  if (problems.length > 0)
    return {
      ok: false,
      message: `Fix ${problems.length === 1 ? "this problem" : "these problems"} first: ${problems
        .slice(0, 5)
        .join(" ")}`,
      problems,
    };

  const files: Record<string, string | null> = catalogueFiles(draft.model);
  for (const s of draft.published.segments)
    if (!draft.model.segments.some((x) => x.id === s.id)) files[`products/${s.id}.json`] = null;
  const summary = summariseChanges(draft.changes);
  try {
    const commit = await commitCatalogue(
      config,
      files,
      `Website catalogue update from the CRM: ${summary}`,
      fetchImpl,
      publishes.map((p) => p.commitSha).filter(Boolean),
    );
    if (!commit)
      return {
        ok: false,
        message: "The website already has these changes. They will clear here shortly.",
      };
    await recordPublish(db, { commitSha: commit.sha, summary, publishedBy: actor });
  } catch (error) {
    if (error instanceof PublishError) return { ok: false, message: error.message };
    throw error;
  }
  return {
    ok: true,
    message: `Publishing ${summary}. The website updates in about 3 minutes.`,
  };
}

/** Updates "building" publishes from the website build results, and returns the latest ones. */
export async function refreshPublishes(
  db: Db,
  config: PublishConfig | undefined = publishConfig(),
  fetchImpl: typeof fetch = fetch,
): Promise<CataloguePublish[]> {
  const publishes = await listPublishes(db);
  if (!config) return publishes;
  let changed = false;
  for (const p of publishes.filter((p) => p.status === "building")) {
    try {
      const state = await buildStatus(config, p.commitSha, fetchImpl);
      if (state === "success") {
        await finishPublish(db, p.id, "live");
        changed = true;
      } else if (state === "failure") {
        await finishPublish(
          db,
          p.id,
          "failed",
          "The website build failed, so the previous version stays live. Your drafts are kept: check them and publish again, or ask for help.",
        );
        changed = true;
      } else if (Date.now() - Date.parse(p.createdAt) > STUCK_MINUTES * 60_000) {
        await finishPublish(
          db,
          p.id,
          "failed",
          "No build result arrived within 20 minutes. Check Vercel, then publish again if needed.",
        );
        changed = true;
      }
    } catch {
      // GitHub unreachable: try again on the next visit.
    }
  }
  return changed ? listPublishes(db) : publishes;
}
