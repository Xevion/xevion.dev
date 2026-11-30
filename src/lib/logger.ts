import { dev } from "$app/env";
import {
  configureSync,
  defaultConsoleFormatter,
  getConsoleSink,
  getLogger,
  type ConsoleFormatter,
} from "@logtape/logtape";

// The default formatter prints only the message, dropping the properties object. Multi-line strings
// (stacks) are printed raw, because inspecting them escapes the newlines.
const withProperties: ConsoleFormatter = (record) => {
  const args = [...defaultConsoleFormatter(record)];
  const inline: Record<string, unknown> = {};
  const blocks: string[] = [];
  for (const [key, value] of Object.entries(record.properties)) {
    if (typeof value === "string" && value.includes("\n"))
      blocks.push(`${key}:\n${value}`);
    else inline[key] = value;
  }
  if (Object.keys(inline).length > 0) args.push(inline);
  if (blocks.length > 0) args.push(`\n${blocks.join("\n")}`);
  return args;
};

try {
  configureSync({
    sinks: { console: getConsoleSink({ formatter: withProperties }) },
    loggers: [
      {
        category: ["logtape", "meta"],
        lowestLevel: "warning",
        sinks: ["console"],
      },
      // Browser code logs under "edit" and "admin" instead of "xevion".
      ...["xevion", "edit", "admin"].map((root) => ({
        category: [root],
        lowestLevel: dev ? ("debug" as const) : ("info" as const),
        sinks: ["console"],
      })),
    ],
  });
} catch (error) {
  // Vite HMR re-evaluates this module; a second configure is expected there.
  if (!(error instanceof Error && error.message.includes("Already configured")))
    throw error;
}

export function getAppLogger(...category: string[]) {
  return getLogger(["xevion", ...category]);
}
