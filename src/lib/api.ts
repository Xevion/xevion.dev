import type {
  ApiAdminProject,
  ApiOgCard,
  ApiTag,
  ApiTagWithCount,
  ApiSiteIdentity,
  ApiSiteSettings,
  ApiProjectMedia,
  ApiRelatedTag,
  ApiSession,
  MediaMetadata,
} from "#lib/bindings/index.ts";
import { ResultAsync, ok, err, type Result } from "neverthrow";
import type {
  CreateProjectData,
  UpdateProjectData,
  CreateTagData,
  UpdateTagData,
} from "./admin-types";
import { apiRequest } from "./api-client";
import type { BodyDoc } from "#lib/edit/content/body.ts";
import { bodyDraft } from "#lib/edit/content/body-draft.svelte.ts";
import { NETWORK_ERROR, toApiError, type ApiError } from "./errors";

export function getAdminProjects(): ResultAsync<ApiAdminProject[], ApiError> {
  return apiRequest<ApiAdminProject[]>("/api/projects", "GET");
}

const keepEtag = (id: string) => (res: Response) => {
  if (res.ok) bodyDraft.setEtag(id, res.headers.get("etag"));
};

/** Loads the stored body and records its ETag in the body draft for the next save. */
export function getProjectContent(id: string): ResultAsync<BodyDoc, ApiError> {
  return apiRequest<BodyDoc>(`/api/projects/${id}/content`, "GET", undefined, {
    onResponse: keepEtag(id),
  });
}

/** Replaces the body if `etag` still names the stored version, and records the new ETag. */
export function putProjectContent(
  id: string,
  doc: BodyDoc,
  etag: string,
): ResultAsync<BodyDoc, ApiError> {
  return apiRequest<BodyDoc>(`/api/projects/${id}/content`, "PUT", doc, {
    headers: { "if-match": etag },
    onResponse: keepEtag(id),
  });
}

export function createAdminProject(
  data: CreateProjectData,
): ResultAsync<ApiAdminProject, ApiError> {
  return apiRequest<ApiAdminProject>("/api/projects", "POST", data);
}

export function updateAdminProject(
  data: UpdateProjectData,
): ResultAsync<ApiAdminProject, ApiError> {
  const { id, ...body } = data;
  return apiRequest<ApiAdminProject>(`/api/projects/${id}`, "PUT", body);
}

export function deleteAdminProject(
  id: string,
): ResultAsync<ApiAdminProject, ApiError> {
  return apiRequest<ApiAdminProject>(`/api/projects/${id}`, "DELETE");
}

export function syncAdminProject(id: string): ResultAsync<unknown, ApiError> {
  return apiRequest<unknown>(`/api/projects/${id}/sync`, "POST");
}

export function getAdminTags(): ResultAsync<ApiTagWithCount[], ApiError> {
  return apiRequest<ApiTagWithCount[]>("/api/tags", "GET");
}

export function createAdminTag(
  data: CreateTagData,
): ResultAsync<ApiTag, ApiError> {
  return apiRequest<ApiTag>("/api/tags", "POST", data);
}

export function updateAdminTag(
  data: UpdateTagData,
): ResultAsync<ApiTag, ApiError> {
  const { id, ...body } = data;
  return apiRequest<ApiTag>(`/api/tags/${id}`, "PUT", body);
}

export function deleteAdminTag(id: string): ResultAsync<unknown, ApiError> {
  return apiRequest<unknown>(`/api/tags/${id}`, "DELETE");
}

export interface TagWithProjects {
  tag: ApiTag;
  projects: ApiAdminProject[];
}

export function getAdminTagBySlug(
  slug: string,
): ResultAsync<TagWithProjects, ApiError> {
  return apiRequest<TagWithProjects>(`/api/tags/${slug}`, "GET");
}

export function getRelatedTags(
  slug: string,
): ResultAsync<ApiRelatedTag[], ApiError> {
  return apiRequest<ApiRelatedTag[]>(`/api/tags/${slug}/related`, "GET");
}

/** What a video upload carries beyond the file: browser-measured facts and a poster frame. */
export interface MediaAnalysisParts {
  metadata?: MediaMetadata;
  poster?: Blob | null;
}

function appendAnalysis(form: FormData, analysis?: MediaAnalysisParts) {
  if (analysis?.metadata && Object.keys(analysis.metadata).length > 0) {
    form.append("metadata", JSON.stringify(analysis.metadata));
  }
  if (analysis?.poster) form.append("poster", analysis.poster, "poster.jpg");
}

export function uploadProjectMedia(
  projectId: string,
  file: File,
  onProgress?: (percent: number) => void,
  blurhash?: string,
  analysis?: MediaAnalysisParts,
): ResultAsync<ApiProjectMedia, ApiError> {
  return ResultAsync.fromSafePromise(
    new Promise<Result<ApiProjectMedia, ApiError>>((resolve) => {
      const xhr = new XMLHttpRequest();
      const formData = new FormData();
      formData.append("file", file);
      if (blurhash) formData.append("blurhash", blurhash);
      appendAnalysis(formData, analysis);

      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && onProgress) {
          onProgress(Math.round((e.loaded / e.total) * 100));
        }
      };

      xhr.onload = () => {
        let json: unknown = null;
        try {
          json = JSON.parse(xhr.responseText);
        } catch {
          // not JSON
        }
        if (xhr.status >= 200 && xhr.status < 300) {
          if (json && typeof json === "object" && "data" in json) {
            resolve(ok((json as { data: ApiProjectMedia }).data));
          } else {
            resolve(
              err({
                status: xhr.status,
                code: "INVALID_RESPONSE",
                message: "Malformed response body",
              }),
            );
          }
          return;
        }
        resolve(err(toApiError(xhr.status, json)));
      };

      xhr.onerror = () => resolve(err(NETWORK_ERROR));

      xhr.open("POST", `/api/projects/${projectId}/media`);
      xhr.withCredentials = true;
      xhr.send(formData);
    }),
  ).andThen((r) => r);
}

/** Attaches a poster and measured facts to a stored video, replacing earlier ones. */
export function setProjectMediaAnalysis(
  projectId: string,
  mediaId: string,
  analysis: MediaAnalysisParts,
): ResultAsync<ApiProjectMedia, ApiError> {
  const form = new FormData();
  appendAnalysis(form, analysis);
  return apiRequest<ApiProjectMedia>(
    `/api/projects/${projectId}/media/${mediaId}/analysis`,
    "PUT",
    form,
  );
}

/** A stored video's bytes, read through the Worker because the media domain has no CORS. */
export function fetchProjectMediaSource(
  projectId: string,
  mediaId: string,
): ResultAsync<Blob, ApiError> {
  return ResultAsync.fromPromise(
    fetch(`/api/projects/${projectId}/media/${mediaId}/source`, {
      credentials: "same-origin",
    }).then(async (res) => {
      if (res.ok) return res.blob();
      const json: unknown = await res.json().catch(() => null);
      throw toApiError(res.status, json);
    }),
    (cause): ApiError =>
      typeof cause === "object" && cause !== null && "status" in cause
        ? (cause as ApiError)
        : NETWORK_ERROR,
  );
}

export function deleteProjectMedia(
  projectId: string,
  mediaId: string,
): ResultAsync<unknown, ApiError> {
  return apiRequest<unknown>(
    `/api/projects/${projectId}/media/${mediaId}`,
    "DELETE",
  );
}

export function reorderProjectMedia(
  projectId: string,
  mediaIds: string[],
): ResultAsync<ApiProjectMedia[], ApiError> {
  return apiRequest<ApiProjectMedia[]>(
    `/api/projects/${projectId}/media/reorder`,
    "PUT",
    { mediaIds },
  );
}

export function getSettings(): ResultAsync<ApiSiteSettings, ApiError> {
  return apiRequest<ApiSiteSettings>("/api/settings", "GET");
}

export function updateSettings(
  settings: ApiSiteSettings,
): ResultAsync<ApiSiteSettings, ApiError> {
  return apiRequest<ApiSiteSettings>("/api/settings", "PUT", settings);
}

export function uploadResume(
  file: File,
): ResultAsync<ApiSiteIdentity, ApiError> {
  const formData = new FormData();
  formData.append("file", file);
  return apiRequest<ApiSiteIdentity>("/api/settings/resume", "POST", formData);
}

export function getSessions(): ResultAsync<ApiSession[], ApiError> {
  return apiRequest<ApiSession[]>("/api/sessions", "GET");
}

export function revokeSession(id: string): ResultAsync<unknown, ApiError> {
  return apiRequest<unknown>(`/api/sessions/${id}`, "DELETE");
}

export function changePassword(
  currentPassword: string,
  newPassword: string,
): ResultAsync<{ revokedSessions: number }, ApiError> {
  return apiRequest<{ revokedSessions: number }>("/api/password", "POST", {
    currentPassword,
    newPassword,
  });
}

export function getOgCards(): ResultAsync<ApiOgCard[], ApiError> {
  return apiRequest<ApiOgCard[]>("/api/previews", "GET");
}
