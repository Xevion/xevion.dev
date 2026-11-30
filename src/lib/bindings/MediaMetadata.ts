import type { FocalPoint } from "./FocalPoint";

/**
 * Optional metadata stored with media
 */
export type MediaMetadata = {
  focalPoint?: FocalPoint;
  /**
   * Accessibility text (the `alt` attribute) — distinct from the visible
   * `label`/`caption` below.
   */
  altText?: string;
  /**
   * Bold title shown under a gallery tile (e.g. "Interactive masking").
   */
  label?: string;
  /**
   * Gray descriptive caption shown under the `label`.
   */
  caption?: string;
  /**
   * Video length in seconds.
   */
  duration?: number;
  /**
   * Video pixel size, from the browser's analysis at upload.
   */
  width?: number;
  height?: number;
  /**
   * Whether a video has an audio track. Absent when it was never analysed.
   */
  hasAudio?: boolean;
};
