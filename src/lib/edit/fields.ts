import type { ApiAdminProject } from "#lib/bindings/index.ts";
import { timeAgo } from "#lib/time.ts";

/** Preset accents offered in the project settings, as stored (bare hex). */
export const ACCENT_SWATCHES = [
  "b7410e",
  "7c3aed",
  "6366f1",
  "0e7490",
  "15803d",
  "f59e0b",
] as const;

/** The stored form of a hex color: bare, lowercase, six digits, or null when malformed. */
export function normalizeHex(input: string): string | null {
  const bare = input.trim().replace(/^#/, "");
  return /^[0-9a-f]{6}$/i.test(bare) ? bare.toLowerCase() : null;
}

export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0) return [...list];
  if (from >= list.length || to >= list.length) return [...list];
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
}

export interface SyncSummary {
  tone: "ok" | "error" | "idle";
  text: string;
}

/** What the repository row says about GitHub sync. */
export function syncSummary(
  project: Pick<
    ApiAdminProject,
    "githubRepo" | "githubSyncedAt" | "githubSyncError"
  >,
  now: number,
): SyncSummary {
  if (project.githubSyncError)
    return { tone: "error", text: `Sync failed: ${project.githubSyncError}` };
  if (project.githubSyncedAt)
    return {
      tone: "ok",
      text: `Synced ${timeAgo(project.githubSyncedAt, now)}`,
    };
  return { tone: "idle", text: "Not synced yet" };
}
