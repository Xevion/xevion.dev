/** A link-preview card the site should have, and what is stored for it. */
export type ApiOgCard = {
  type: "index" | "projects" | "project";
  /** Project id, for `project` cards. */
  id?: string;
  label: string;
  /** Hidden projects keep a card even though the page is not public. */
  hidden?: boolean;
  /** When the stored object was written; absent when none exists. */
  storedAt?: string;
  size?: number;
  /** The project changed after its card was written. */
  stale?: boolean;
};
