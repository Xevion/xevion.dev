export type ManageTab = "tags" | "sessions" | "previews" | "site";

/** What the open drawer shows; kept in the history entry so Back closes it. */
export type DrawerState =
  | { kind: "project" }
  | { kind: "new-project" }
  | { kind: "manage"; tab: ManageTab; tag?: string };

export const MANAGE_TABS: { id: ManageTab; label: string }[] = [
  { id: "tags", label: "Tags" },
  { id: "sessions", label: "Sessions" },
  { id: "previews", label: "Link previews" },
  { id: "site", label: "Site settings" },
];
