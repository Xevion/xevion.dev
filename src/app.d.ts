import type { Db } from "#lib/server/db/index.ts";
import type { AuthUser } from "#lib/server/sessions.ts";
import type { ApiErrorCode } from "#lib/server/api.ts";
import type { DrawerState } from "#lib/edit/drawer-state.ts";

declare global {
  namespace App {
    interface Error {
      code?: ApiErrorCode;
      fieldErrors?: Record<string, string>;
      errorId?: string;
    }
    interface Locals {
      db: Db;
      user: AuthUser | null;
    }
    interface PageState {
      drawer?: DrawerState;
      discordModal?: {
        open: boolean;
        username: string;
      };
    }
  }
}

export {};
