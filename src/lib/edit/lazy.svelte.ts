import { getLogger } from "@logtape/logtape";

const logger = getLogger(["edit", "lazy"]);

const MAX_ATTEMPTS = 4;
const RETRY_MS = 2000;

/**
 * Loads an edit-mode module the first time `when` turns true. Call it during
 * component initialisation; the dynamic import keeps the module out of the
 * chunks anonymous visitors download.
 */
export function lazyModule<T>(load: () => Promise<T>, when: () => boolean) {
  let loaded = $state.raw<T | null>(null);
  let retry = $state(0);
  let started = false;
  let failures = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  $effect(() => {
    void retry;
    if (!when()) {
      failures = 0;
      return;
    }
    if (started) return;
    started = true;
    load().then(
      (mod) => (loaded = mod),
      (cause: unknown) => {
        started = false;
        failures++;
        logger.error("Failed to load edit mode", {
          cause: String(cause),
          attempt: failures,
        });
        if (failures < MAX_ATTEMPTS)
          timer = setTimeout(() => retry++, RETRY_MS * 2 ** (failures - 1));
      },
    );
    return () => clearTimeout(timer);
  });

  return {
    get current(): T | null {
      return loaded;
    },
  };
}
