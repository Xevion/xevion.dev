import { Extension, type Range } from "@tiptap/core";
import { Suggestion, exitSuggestion } from "@tiptap/suggestion";
import { computePosition, flip, offset, shift, size } from "@floating-ui/dom";
import { mount, unmount } from "svelte";
import InsertMenu from "#lib/components/edit/content/InsertMenu.svelte";
import {
  filterInsertItems,
  type InsertItem,
} from "#lib/edit/content/insert-items.ts";
import { visibleRect } from "#lib/edit/content/viewport.svelte.ts";

/** What the mounted menu reads: the plugin owns the query and keys, the menu renders and clicks. */
export type SlashMenuState = {
  items: InsertItem[];
  selectedIndex: number;
  select: (item: InsertItem) => void;
};

type CaretRect = (() => DOMRect | null) | null | undefined;

/**
 * The "/" menu that inserts blocks. Typing "/" at the start of a line, or
 * after a space, lists them; the query filters, arrows and Enter choose.
 */
export const SlashCommand = Extension.create<{
  pickMedia: (range: Range) => void;
}>({
  name: "slashCommand",
  addOptions: () => ({ pickMedia: () => {} }),

  addProseMirrorPlugins() {
    const { pickMedia } = this.options;
    return [
      Suggestion<InsertItem, InsertItem>({
        editor: this.editor,
        char: "/",
        command: ({ editor, range, props }) =>
          props.run({ editor, range, pickMedia }),
        items: ({ query }) => filterInsertItems(query),
        render: () => {
          const menu: SlashMenuState = $state({
            items: [],
            selectedIndex: 0,
            select: () => {},
          });
          let popup: HTMLElement | null = null;
          let app: ReturnType<typeof mount> | null = null;

          const reposition = (rect: CaretRect) => {
            if (!popup || !rect) return;
            const rootBoundary = visibleRect();
            void computePosition(
              { getBoundingClientRect: () => rect() ?? new DOMRect() },
              popup,
              {
                placement: "bottom-start",
                strategy: "fixed",
                middleware: [
                  offset(6),
                  flip({ rootBoundary }),
                  shift({ padding: 8, rootBoundary }),
                  size({
                    rootBoundary,
                    padding: 8,
                    apply: ({ availableHeight }) =>
                      popup?.style.setProperty(
                        "--menu-max",
                        `${Math.max(160, Math.floor(availableHeight))}px`,
                      ),
                  }),
                ],
              },
            ).then(({ x, y }) => {
              if (!popup) return;
              popup.style.left = `${x}px`;
              popup.style.top = `${y}px`;
            });
          };

          const set = (props: {
            items: InsertItem[];
            command: (item: InsertItem) => void;
            clientRect?: CaretRect;
          }) => {
            menu.items = props.items;
            menu.selectedIndex = 0;
            menu.select = (item) => props.command(item);
            reposition(props.clientRect);
          };

          return {
            onStart: (props) => {
              popup = document.createElement("div");
              popup.popover = "manual";
              Object.assign(popup.style, {
                position: "fixed",
                inset: "auto",
                margin: "0",
                padding: "0",
                border: "0",
                background: "transparent",
                overflow: "visible",
              });
              document.body.appendChild(popup);
              popup.showPopover();
              app = mount(InsertMenu, { target: popup, props: { menu } });
              set(props);
            },
            onUpdate: set,
            onKeyDown: ({ event, view }) => {
              if (menu.items.length === 0) return false;
              if (event.key === "ArrowDown") {
                menu.selectedIndex =
                  (menu.selectedIndex + 1) % menu.items.length;
                return true;
              }
              if (event.key === "ArrowUp") {
                menu.selectedIndex =
                  (menu.selectedIndex - 1 + menu.items.length) %
                  menu.items.length;
                return true;
              }
              if (event.key === "Enter") {
                menu.select(menu.items[menu.selectedIndex]!);
                return true;
              }
              if (event.key === "Escape") {
                exitSuggestion(view);
                return true;
              }
              return false;
            },
            onExit: () => {
              if (app) void unmount(app);
              popup?.remove();
              app = null;
              popup = null;
            },
          };
        },
      }),
    ];
  },
});
