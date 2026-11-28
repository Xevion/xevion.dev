/**
 * Compact view of a related project, resolved for the detail page's "Related
 * list. Carries just what the card renders: name, slug, the one-line
 * description, the authored `projectType`, and the accent (for the generated
 * cover thumbnail).
 */
export type ApiRelatedProject = {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  projectType?: string;
  accentColor?: string;
};
