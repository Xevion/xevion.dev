import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { GET, PUT } from "../../routes/api/projects/[ref]/content/+server.ts";
import { projects } from "./db/schema.ts";
import { resetDb, testDb } from "./db/test-db.ts";
import {
  insertProject,
  replaceProject,
  storeRenderedContent,
  type ProjectWrite,
} from "./projects.ts";

const db = testDb();

const metadata = {
  slug: "probe",
  name: "Probe",
  shortDescription: "short",
  status: "active",
  hidden: false,
  private: false,
  githubRepo: null,
  githubRepoId: null,
  demoUrl: null,
  projectType: null,
  accentColor: null,
  terminalCast: null,
} satisfies Omit<ProjectWrite, "detailContent" | "renderedHtml" | "toc">;

const base: ProjectWrite = {
  ...metadata,
  detailContent: null,
  renderedHtml: null,
  toc: null,
};

const doc = (text: string) => ({
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text }] }],
});

function call(
  handler: typeof GET | typeof PUT,
  ref: string,
  init?: { body?: unknown; ifMatch?: string },
) {
  const headers = new Headers();
  if (init?.ifMatch !== undefined) headers.set("if-match", init.ifMatch);
  const request = new Request("http://localhost/content", {
    method: init?.body === undefined ? "GET" : "PUT",
    headers,
    body: init?.body === undefined ? undefined : JSON.stringify(init.body),
  });
  return handler({
    params: { ref },
    locals: { db, user: { id: "u" } },
    request,
  } as never);
}

const etagOf = (res: Response) => res.headers.get("etag")!;

async function put(ref: string, body: unknown, ifMatch?: string) {
  try {
    return await call(PUT, ref, { body, ifMatch });
  } catch (e) {
    return e as { status: number };
  }
}

beforeEach(resetDb);

describe("content ETag", () => {
  it("is the content version and moves only when the body is written", async () => {
    const id = await insertProject(db, base, [], []);
    const first = etagOf(await call(GET, id));
    expect(first).toBe('"0"');

    await replaceProject(
      db,
      id,
      { ...metadata, name: "Renamed" },
      [],
      [],
      false,
    );
    expect(etagOf(await call(GET, id))).toBe(first);

    const saved = await put(id, doc("one"), first);
    expect((saved as Response).status).toBe(200);
    expect(etagOf(saved as Response)).toBe('"1"');
    expect(etagOf(await call(GET, id))).toBe('"1"');
  });

  it("moves when a project PUT carries a different body", async () => {
    const id = await insertProject(db, base, [], []);
    const first = etagOf(await call(GET, id));

    await replaceProject(
      db,
      id,
      { ...metadata, detailContent: doc("from a project PUT") },
      [],
      [],
      false,
    );
    expect(etagOf(await call(GET, id))).not.toBe(first);
  });

  it("rejects a stale If-Match even after an unrelated write refreshed updated_at", async () => {
    const id = await insertProject(db, base, [], []);
    const loaded = etagOf(await call(GET, id));

    await put(id, doc("from the CLI"), loaded);
    await replaceProject(
      db,
      id,
      { ...metadata, featured: true },
      [],
      [],
      false,
    );

    const stale = await put(id, doc("stale browser copy"), loaded);
    expect((stale as { status: number }).status).toBe(412);

    const row = await db
      .select()
      .from(projects)
      .where(eq(projects.id, id))
      .get();
    expect(JSON.stringify(row?.detailContent)).toContain("from the CLI");
  });

  it("lets only one of two saves from the same version win", async () => {
    const id = await insertProject(db, base, [], []);
    const loaded = etagOf(await call(GET, id));

    const [a, b] = await Promise.all([
      put(id, doc("a"), loaded),
      put(id, doc("b"), loaded),
    ]);
    const statuses = [a, b].map((r) => r.status).sort();
    expect(statuses).toEqual([200, 412]);
  });

  it("accepts the GET's ETag from a CLI-style write and chains on the response ETag", async () => {
    const id = await insertProject(db, base, [], []);
    const get = await call(GET, id);
    const next = await put(id, doc("one"), etagOf(get));
    const again = await put(id, doc("two"), etagOf(next as Response));
    expect((again as Response).status).toBe(200);
    expect(etagOf(again as Response)).toBe('"2"');
  });

  it("does not move when rendered content is backfilled", async () => {
    const id = await insertProject(
      db,
      { ...base, detailContent: doc("x") },
      [],
      [],
    );
    await storeRenderedContent(db, id, {
      detailContent: doc("x"),
      renderedHtml: "<p>x</p>",
      toc: null,
    });
    expect(etagOf(await call(GET, id))).toBe('"0"');
  });
});
