// SQLite INSERT emission shared by the legacy import scripts.

export type Value =
  | string
  | number
  | boolean
  | null
  | Date
  | object
  | undefined;

function quote(text: string): string {
  return `'${text.replaceAll("'", "''")}'`;
}

function literal(value: Value): string {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "boolean") return value ? "1" : "0";
  if (typeof value === "number" || typeof value === "bigint")
    return String(value);
  if (value instanceof Date) return String(Math.floor(value.getTime() / 1000));
  if (typeof value === "object") return quote(JSON.stringify(value));
  return quote(value);
}

// D1 rejects a single statement over 100 KB.
const STATEMENT_LIMIT = 100_000;

export class SqlScript {
  readonly statements: string[] = [];

  insert(table: string, row: Record<string, Value>, verb = "INSERT"): void {
    const columns = Object.keys(row);
    const sql = `${verb} INTO \`${table}\` (${columns.map((c) => `\`${c}\``).join(", ")}) VALUES (${columns
      .map((c) => literal(row[c]))
      .join(", ")});`;
    if (sql.length > STATEMENT_LIMIT) {
      throw new Error(
        `${table} row exceeds D1's statement limit (${sql.length} bytes)`,
      );
    }
    this.statements.push(sql);
  }

  /** The deferred check keeps insert order flexible. */
  toString(): string {
    return ["PRAGMA defer_foreign_keys = true;", ...this.statements, ""].join(
      "\n",
    );
  }
}

/** Refuses to emit into a database that already holds projects or tags unless forced. */
export async function assertEmptyTarget(
  target: string,
  force: boolean,
): Promise<void> {
  if (force) return;
  if (target !== "local" && target !== "remote")
    throw new Error("--target must be local or remote");

  const proc = Bun.spawn(
    [
      "bunx",
      "wrangler",
      "d1",
      "execute",
      "xevion-dev",
      `--${target}`,
      "--json",
      "--command",
      "SELECT (SELECT count(*) FROM projects) + (SELECT count(*) FROM tags) AS n",
    ],
    { stdout: "pipe", stderr: "inherit" },
  );
  const [out, code] = await Promise.all([
    new Response(proc.stdout).text(),
    proc.exited,
  ]);
  const rows =
    code === 0
      ? (JSON.parse(out) as { results: { n: number }[] }[])[0]?.results
      : undefined;
  if (!rows?.[0])
    throw new Error(
      `could not read the ${target} database to confirm it is empty; fix that or pass --force`,
    );
  if (rows[0].n > 0)
    throw new Error(
      `the ${target} database already has projects or tags, and this import would overwrite or collide with them; pass --force to run anyway`,
    );
}
