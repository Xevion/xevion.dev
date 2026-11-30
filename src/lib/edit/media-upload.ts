import { ResultAsync, errAsync } from "neverthrow";
import {
  fetchProjectMediaSource,
  setProjectMediaAnalysis,
  uploadProjectMedia,
  type MediaAnalysisParts,
} from "#lib/api.ts";
import { blurhashForImage } from "#lib/blurhash-client.ts";
import type { ApiProjectMedia } from "#lib/bindings/index.ts";
import type { ApiError } from "#lib/errors.ts";
import { analyzeVideo } from "#lib/edit/video-analysis.ts";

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

/** Uploads one file to a project's media: a blurhash for images, audio facts and a poster for videos. */
export function uploadMedia(
  projectId: string,
  file: File,
  onProgress?: (percent: number) => void,
): ResultAsync<ApiProjectMedia, ApiError> {
  const prepare = async () => {
    if (file.type.startsWith("image/")) {
      return { blurhash: await blurhashForImage(file), analysis: undefined };
    }
    const { facts, poster } = await analyzeVideo(file);
    return {
      blurhash: undefined,
      analysis: { metadata: facts, poster } satisfies MediaAnalysisParts,
    };
  };
  return ResultAsync.fromSafePromise(prepare()).andThen((p) =>
    uploadProjectMedia(projectId, file, onProgress, p.blurhash, p.analysis),
  );
}

/** Downloads a stored video, measures it in the browser and stores the result on its row. */
export function analyzeStoredVideo(
  projectId: string,
  media: ApiProjectMedia,
): ResultAsync<ApiProjectMedia, ApiError> {
  return fetchProjectMediaSource(projectId, media.id)
    .andThen((blob) => ResultAsync.fromSafePromise(analyzeVideo(blob)))
    .andThen(({ facts, poster }) =>
      Object.keys(facts).length === 0 && !poster
        ? errAsync<ApiProjectMedia, ApiError>({
            status: 422,
            code: "UNREADABLE_VIDEO",
            message: "This browser could not read the video",
          })
        : setProjectMediaAnalysis(projectId, media.id, {
            metadata: facts,
            poster,
          }),
    );
}
