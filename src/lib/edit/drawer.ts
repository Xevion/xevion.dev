import { goto } from "$app/navigation";
import { page } from "$app/state";
import {
  MANAGE_TABS,
  type DrawerState,
  type ManageTab,
} from "#lib/edit/drawer-state.ts";

const TAB_KEY = "xevion.manage-tab";

/** The Manage tab the owner was last on, Tags by default. */
export function lastManageTab(): ManageTab {
  try {
    const saved = localStorage.getItem(TAB_KEY);
    return MANAGE_TABS.find((t) => t.id === saved)?.id ?? "tags";
  } catch {
    return "tags";
  }
}

export function rememberManageTab(tab: ManageTab) {
  try {
    localStorage.setItem(TAB_KEY, tab);
  } catch {
    // storage unavailable; the next open falls back to Tags
  }
}

// The path a drawer was opened on: a slug change moves the entry elsewhere, and
// the entry before it then points at a page that no longer exists.
let openedOn: string | null = null;
let opener: Element | null = null;

/** The control that opened the drawer, which gets focus back when it closes. */
export function takeOpener(): Element | null {
  const taken = opener;
  opener = null;
  return taken;
}

/** Opens a drawer as a new history entry on the current URL. */
export function openDrawer(drawer: DrawerState) {
  openedOn = page.url.pathname;
  opener = document.activeElement;
  void goto(page.url.href, { shallow: true, state: { drawer } });
}

/** Moves within an open drawer without adding a history entry. */
export function replaceDrawer(drawer: DrawerState) {
  void goto(page.url.href, { shallow: true, replace: true, state: { drawer } });
}

/** Steps into a drawer sub-view; Back returns to the view before it. */
export function pushDrawer(drawer: DrawerState) {
  void goto(page.url.href, { shallow: true, state: { drawer } });
}

export function closeDrawer() {
  if (openedOn !== null && openedOn !== page.url.pathname) {
    openedOn = null;
    void clearDrawer();
    return;
  }
  history.back();
}

/** Drops the drawer from the current history entry in place. */
export function clearDrawer(): Promise<void> {
  return goto(page.url.href, { shallow: true, replace: true, state: {} });
}
