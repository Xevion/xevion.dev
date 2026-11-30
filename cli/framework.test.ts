import { describe, expect, it } from "vitest";
import {
  UsageExit,
  dispatch,
  resolve,
  type CommandNode,
  type Parsed,
} from "./framework.ts";

function tree(calls: { parsed?: Parsed; api?: string; json?: boolean }) {
  const root: CommandNode = {
    name: "xevion",
    description: "root",
    children: [
      {
        name: "projects",
        description: "projects",
        children: [
          {
            name: "list",
            description: "list",
            flags: { limit: { type: Number, description: "limit" } },
            run: (parsed, ctx) => {
              calls.parsed = parsed;
              calls.api = ctx.api;
              calls.json = ctx.json;
            },
          },
        ],
      },
      { name: "session", description: "session", run: () => {} },
    ],
  };
  return root;
}

describe("resolve", () => {
  const root = tree({});

  it.each([
    [["projects", "list"], ["projects", "list"], []],
    [["--json", "projects", "list"], ["projects", "list"], ["--json"]],
    [
      ["--api", "local", "projects", "list"],
      ["projects", "list"],
      ["--api", "local"],
    ],
    [
      ["--api=local", "projects", "list"],
      ["projects", "list"],
      ["--api=local"],
    ],
    [
      ["--config=/x.toml", "--json", "projects", "--api", "a", "list"],
      ["projects", "list"],
      ["--config=/x.toml", "--json", "--api", "a"],
    ],
    [
      ["projects", "list", "--limit", "3"],
      ["projects", "list"],
      ["--limit", "3"],
    ],
  ])("%j descends to %j", (argv, path, rest) => {
    const resolved = resolve(root, argv);
    expect(resolved.path).toEqual(path);
    expect(resolved.rest).toEqual(rest);
  });

  it("stops at an unknown flag", () => {
    const resolved = resolve(root, ["--bogus", "projects", "list"]);
    expect(resolved.path).toEqual([]);
    expect(resolved.rest).toEqual(["--bogus", "projects", "list"]);
  });
});

describe("dispatch", () => {
  it.each([
    [["--json", "projects", "list"], undefined, true],
    [["--api=local", "projects", "list"], "local", false],
    [["projects", "--api", "local", "--json", "list"], "local", true],
  ])("runs the leaf for %j", async (argv, api, json) => {
    const calls: { parsed?: Parsed; api?: string; json?: boolean } = {};
    await dispatch(tree(calls), argv);
    expect(calls.parsed).toBeDefined();
    expect(calls.api).toBe(api);
    expect(calls.json).toBe(json);
  });

  it("shows group help on stderr when only global flags are given", async () => {
    const err = await dispatch(tree({}), ["--json", "projects"]).catch(
      (e: unknown) => e,
    );
    expect(err).toBeInstanceOf(UsageExit);
    expect((err as UsageExit).exitCode).toBe(2);
    expect((err as UsageExit).output).toContain("xevion projects");
  });

  it("rejects an unknown subcommand after global flags", async () => {
    const err = await dispatch(tree({}), ["--json", "nope"]).catch(
      (e: unknown) => e,
    );
    expect(err).toBeInstanceOf(UsageExit);
    expect((err as UsageExit).exitCode).toBe(2);
    expect((err as UsageExit).output).toContain(
      "unrecognized subcommand 'nope'",
    );
  });
});
