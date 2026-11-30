import { ResultAsync } from "neverthrow";
import { uploadProjectMedia } from "#lib/api.ts";
import { blurhashForImage } from "#lib/blurhash-client.ts";
import type { ApiProjectMedia } from "#lib/bindings/index.ts";
import type { ApiError } from "#lib/errors.ts";

/** MIME types the media upload endpoint takes. */
export const MEDIA_ACCEPT = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/avif",
  "video/mp4",
  "video/webm",
  "video/quicktime",
];

export function isAcceptedMedia(file: File): boolean {
  return MEDIA_ACCEPT.includes(file.type);
}

/** Uploads one file to a project's media, computing the blurhash for images first. */
export function uploadMedia(
  projectId: string,
  file: File,
  onProgress?: (percent: number) => void,
): ResultAsync<ApiProjectMedia, ApiError> {
  return ResultAsync.fromSafePromise(
    file.type.startsWith("image/")
      ? blurhashForImage(file)
      : Promise.resolve(undefined),
  ).andThen((blurhash) =>
    uploadProjectMedia(projectId, file, onProgress, blurhash),
  );
}
