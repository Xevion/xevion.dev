import { getLogger } from "@logtape/logtape";
import { telemetry } from "#lib/telemetry/index.ts";
import { apiRequest } from "#lib/api-client.ts";
import type { ApiError } from "#lib/errors.ts";

const logger = getLogger(["admin", "auth"]);

interface SessionInfo {
  username: string;
}

class AuthStore {
  /** Resolves to null on success, or the failure so the caller can tell bad credentials from rate limiting. */
  async login(username: string, password: string): Promise<ApiError | null> {
    const result = await apiRequest<SessionInfo>(
      "/api/login",
      "POST",
      { username, password },
      { redirectOnUnauthorized: false },
    );
    if (result.isErr()) return result.error;

    telemetry.identifyAdmin(result.value.username);
    return null;
  }

  /** Resolves to null once the session is revoked, or the failure when it may still be live. */
  async logout(): Promise<ApiError | null> {
    const result = await apiRequest<null>("/api/logout", "POST", undefined, {
      redirectOnUnauthorized: false,
    });
    if (result.isErr()) {
      logger.error("Logout failed", { error: result.error });
      // A 401 means the session was already gone, which is what signing out wanted.
      if (result.error.status !== 401) return result.error;
    }
    telemetry.reset();
    return null;
  }
}

export const authStore = new AuthStore();
