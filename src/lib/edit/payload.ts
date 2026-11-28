import type { ApiProjectDetail, ApiSiteSettings } from "#lib/bindings/index.ts";
import type { UpdateProjectData } from "#lib/admin-types.ts";

export interface ProjectEdits {
  name?: string;
  shortDescription?: string;
}

/**
 * The full update body for a loaded project with `edits` applied.
 *
 * A project update replaces every editorial field and omitted ones are
 * cleared, so each stored value is carried over. The document is left out on
 * purpose: omitting it keeps the stored body untouched.
 */
export function projectUpdate(
  project: ApiProjectDetail,
  edits: ProjectEdits,
): UpdateProjectData {
  return {
    id: project.id,
    name: edits.name ?? project.name,
    slug: project.slug,
    shortDescription: edits.shortDescription ?? project.shortDescription,
    status: project.status,
    hidden: project.hidden,
    private: project.private,
    featured: project.featured,
    githubRepo: project.githubRepo,
    demoUrl: project.demoUrl,
    projectType: project.projectType,
    accentColor: project.accentColor,
    terminalCast: project.terminalCast,
    tagIds: project.tags.map((t) => t.id),
    relatedIds: project.related.map((r) => r.id),
  };
}

export type IdentityField = "displayName" | "occupation" | "bio";

/** The full settings body with one identity field replaced. */
export function settingsUpdate(
  settings: ApiSiteSettings,
  field: IdentityField,
  value: string,
): ApiSiteSettings {
  return {
    ...settings,
    identity: { ...settings.identity, [field]: value },
  };
}

/** Collapses whitespace runs for single-line fields; keeps newlines for multi-line ones. */
export function normalizeText(raw: string, multiline: boolean): string {
  const text = raw.replace(/\r\n?/g, "\n");
  return multiline
    ? text.replace(/[ \t]+\n/g, "\n").trim()
    : text.replace(/\s+/g, " ").trim();
}
