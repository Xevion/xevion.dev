import { and, count, eq, gt } from "drizzle-orm";
import type { ApiAccountSummary } from "#lib/bindings/index.ts";
import { initialsOf } from "#lib/edit/initials.ts";
import type { Db } from "./db/index.ts";
import { sessions, tags } from "./db/schema.ts";
import type { AuthUser } from "./sessions.ts";

export async function getAccountSummary(
  db: Db,
  user: AuthUser,
  displayName: string,
): Promise<ApiAccountSummary> {
  const [tagRow, sessionRow] = await Promise.all([
    db.select({ n: count() }).from(tags).get(),
    db
      .select({ n: count() })
      .from(sessions)
      .where(
        and(eq(sessions.userId, user.id), gt(sessions.expiresAt, new Date())),
      )
      .get(),
  ]);
  return {
    username: user.username,
    initials: initialsOf(displayName || user.username),
    tagCount: tagRow?.n ?? 0,
    sessionCount: sessionRow?.n ?? 0,
  };
}
