import type {
  ApiProjectDetail,
  ApiSiteSettings,
  ApiSocialLink,
  ProjectStatus,
} from "#lib/bindings/index.ts";
import type { UpdateProjectData } from "#lib/admin-types.ts";

/** Fields an edit may change; an absent key keeps the stored value, an empty string clears one. */
export interface ProjectEdits {
  name?: string;
  shortDescription?: string;
  slug?: string;
  status?: ProjectStatus;
  hidden?: boolean;
  private?: boolean;
  featured?: boolean;
  githubRepo?: string;
  demoUrl?: string;
  projectType?: string;
  accentColor?: string;
  tagIds?: string[];
  relatedIds?: string[];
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
    slug: edits.slug ?? project.slug,
    shortDescription: edits.shortDescription ?? project.shortDescription,
    status: edits.status ?? project.status,
    hidden: edits.hidden ?? project.hidden,
    private: edits.private ?? project.private,
    featured: edits.featured ?? project.featured,
    githubRepo: edits.githubRepo ?? project.githubRepo,
    demoUrl: edits.demoUrl ?? project.demoUrl,
    projectType: edits.projectType ?? project.projectType,
    accentColor: edits.accentColor ?? project.accentColor,
    terminalCast: project.terminalCast,
    tagIds: edits.tagIds ?? project.tags.map((t) => t.id),
    relatedIds: edits.relatedIds ?? project.related.map((r) => r.id),
  };
}

export interface FieldDrafts {
  name: string | null;
  shortDescription: string | null;
}

/** The fields a save settled: sent, and not typed over since. Newer typing stays a draft. */
export function settledFields(
  current: FieldDrafts,
  sent: FieldDrafts,
): Record<keyof FieldDrafts, boolean> {
  return {
    name: sent.name !== null && current.name === sent.name,
    shortDescription:
      sent.shortDescription !== null &&
      current.shortDescription === sent.shortDescription,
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

export interface SiteEdits {
  siteTitle?: string;
  /** Links in their new order; fields other than `id` replace the stored ones. */
  socialLinks?: ApiSocialLink[];
}

/**
 * The settings body with only the site-title and social-link edits applied to
 * freshly loaded settings, so identity fields edited inline elsewhere are not
 * overwritten by a stale copy.
 */
export function mergeSettings(
  fresh: ApiSiteSettings,
  edits: SiteEdits,
): ApiSiteSettings {
  const identity = {
    ...fresh.identity,
    siteTitle: edits.siteTitle ?? fresh.identity.siteTitle,
  };
  if (!edits.socialLinks) return { identity, socialLinks: fresh.socialLinks };

  const known = new Set(fresh.socialLinks.map((l) => l.id));
  const edited = edits.socialLinks.filter((l) => known.has(l.id));
  const editedIds = new Set(edited.map((l) => l.id));
  const rest = fresh.socialLinks.filter((l) => !editedIds.has(l.id));
  return {
    identity,
    socialLinks: [...edited, ...rest].map((l, displayOrder) => ({
      ...l,
      displayOrder,
    })),
  };
}

/** Collapses whitespace runs for single-line fields; keeps newlines for multi-line ones. */
export function normalizeText(raw: string, multiline: boolean): string {
  const text = raw.replace(/\r\n?/g, "\n");
  return multiline
    ? text.replace(/[ \t]+\n/g, "\n").trim()
    : text.replace(/\s+/g, " ").trim();
}
