/**
 * The signed-in owner as the public pages see them: just enough to render the
 * header's account menu without a client round trip.
 */
export type ApiAccountSummary = {
  username: string;
  /** Up to two letters for the avatar button. */
  initials: string;
  tagCount: number;
  sessionCount: number;
};
