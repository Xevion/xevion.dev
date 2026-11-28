import { getLogger } from "@logtape/logtape";

const logger = getLogger(["edit", "lazy"]);

/**
 * Loads an edit-mode module the first time `when` turns true. Call it during
 * component initialisation; the dynamic import keeps the module out of the
 * chunks anonymous visitors download.
 */
export function lazyModule<T>(load: () => Promise<T>, when: () => boolean) {
  let loaded = $state.raw<T | null>(null);
  let started = false;

  $effect(() => {
    if (!when() || started) return;
    started = true;
    load().then(
      (mod) => (loaded = mod),
      (cause: unknown) => {
        started = false;
        logger.error("Failed to load edit mode", { cause: String(cause) });
      },
    );
  });

  return {
    get current(): T | null {
      return loaded;
    },
  };
}
