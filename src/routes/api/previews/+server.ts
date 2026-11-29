import { ok } from "#lib/server/api.ts";
import { projects } from "#lib/server/db/schema.ts";
import { listStoredOgCards } from "#lib/server/og.ts";
import { buildOgCards } from "#lib/og-types.ts";
import type { RequestHandler } from "./$types";

/** Every link-preview card the site should have, with what R2 holds for each. */
export const GET: RequestHandler = async ({ locals }) => {
  const [rows, stored] = await Promise.all([
    locals.db
      .select({
        id: projects.id,
        name: projects.name,
        hidden: projects.hidden,
        updatedAt: projects.updatedAt,
      })
      .from(projects),
    listStoredOgCards(),
  ]);
  return ok(buildOgCards(rows, stored));
};
