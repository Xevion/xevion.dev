import { expect, test } from "vitest";
import { createSerialQueue } from "./serial.ts";

test("runs tasks in order even when an earlier one is slower or fails", async () => {
  const queue = createSerialQueue();
  const log: string[] = [];

  const slow = queue.run(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
    log.push("slow");
    throw new Error("boom");
  });
  const fast = queue.run(async () => {
    log.push("fast");
    return 2;
  });

  await expect(slow).rejects.toThrow("boom");
  await expect(fast).resolves.toBe(2);
  expect(log).toEqual(["slow", "fast"]);
});
