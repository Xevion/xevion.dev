import { beforeEach, describe, expect, it, vi } from "vitest";
import { err, ok } from "neverthrow";

const mocks = vi.hoisted(() => ({
  page: { data: {} as Record<string, unknown>, state: {} },
  refreshAll: vi.fn(async () => {}),
  updateAdminProject: vi.fn(),
  putProjectContent: vi.fn(),
  etagFor: vi.fn(),
}));

vi.mock("$app/navigation", () => ({
  goto: vi.fn(),
  refreshAll: mocks.refreshAll,
}));
vi.mock("$app/state", () => ({ page: mocks.page }));
vi.mock("#lib/api.ts", () => ({
  updateAdminProject: mocks.updateAdminProject,
  putProjectContent: mocks.putProjectContent,
}));
vi.mock("#lib/edit/content/body-draft.svelte.ts", () => ({
  bodyDraft: { etagFor: mocks.etagFor },
}));

const { writeContent, writeProject, isProjectChanged } =
  await import("./project-write.ts");

const project = (id: string, tagIds: string[] = []) => ({
  id,
  slug: id,
  name: id,
  shortDescription: "",
  status: "active",
  hidden: false,
  private: false,
  featured: false,
  githubRepo: null,
  demoUrl: null,
  projectType: null,
  accentColor: null,
  terminalCast: null,
  tags: tagIds.map((tagId) => ({ id: tagId })),
  related: [],
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.refreshAll.mockReset();
  mocks.page.data = { project: project("a") };
  mocks.updateAdminProject.mockImplementation(async (body: { id: string }) =>
    ok({ slug: body.id }),
  );
});

describe("writeProject", () => {
  it("resolves with a project-changed error instead of writing to another project", async () => {
    mocks.page.data = { project: project("b") };
    const result = await writeProject("a", { featured: true });
    expect(result.isErr() && isProjectChanged(result.error)).toBe(true);

    mocks.page.data = {};
    const gone = await writeProject("a", { featured: true });
    expect(gone.isErr() && isProjectChanged(gone.error)).toBe(true);
    expect(mocks.updateAdminProject).not.toHaveBeenCalled();
  });

  it("derives function edits from the project as it stands at the write's turn", async () => {
    mocks.refreshAll.mockImplementation(async () => {
      const sent = mocks.updateAdminProject.mock.lastCall![0] as {
        tagIds: string[];
      };
      mocks.page.data = { project: project("a", sent.tagIds) };
    });
    const addTag = (tag: string) => (p: { tags: { id: string }[] }) => ({
      tagIds: [...p.tags.map((t) => t.id), tag],
    });

    await Promise.all([
      writeProject("a", addTag("t1")),
      writeProject("a", addTag("t2")),
    ]);

    const sent = mocks.updateAdminProject.mock.calls.map(
      ([body]) => (body as { tagIds: string[] }).tagIds,
    );
    expect(sent).toEqual([["t1"], ["t1", "t2"]]);
  });
});

describe("writeContent", () => {
  it("sends the draft's etag, not anything from the page data", async () => {
    mocks.etagFor.mockReturnValue('"3"');
    mocks.putProjectContent.mockResolvedValue(ok({ type: "doc" }));
    const doc = { type: "doc" };

    const result = await writeContent("a", doc);

    expect(result.isOk()).toBe(true);
    expect(mocks.etagFor).toHaveBeenCalledWith("a");
    expect(mocks.putProjectContent).toHaveBeenCalledWith("a", doc, '"3"');
    expect(mocks.refreshAll).toHaveBeenCalled();
  });

  it("does not put the body to another project after a navigation", async () => {
    mocks.page.data = { project: project("b") };
    mocks.etagFor.mockReturnValue('"3"');
    const result = await writeContent("a", { type: "doc" });
    expect(result.isErr() && isProjectChanged(result.error)).toBe(true);
    expect(mocks.putProjectContent).not.toHaveBeenCalled();
  });

  it("refuses to write without a loaded etag rather than overwrite blindly", async () => {
    mocks.etagFor.mockReturnValue(null);
    const result = await writeContent("a", { type: "doc" });
    expect(result.isErr() && result.error.code).toBe("BODY_NOT_LOADED");
    expect(mocks.putProjectContent).not.toHaveBeenCalled();
  });

  it("reloads the page data when the etag is rejected", async () => {
    mocks.etagFor.mockReturnValue('"3"');
    mocks.putProjectContent.mockResolvedValue(
      err({ status: 412, code: "PRECONDITION_FAILED", message: "stale" }),
    );
    const result = await writeContent("a", { type: "doc" });
    expect(result.isErr()).toBe(true);
    expect(mocks.refreshAll).toHaveBeenCalled();
  });
});
