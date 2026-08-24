/**
 * Format classification shared by every filesystem-shaped PhotoSource implementation
 * (tauriDesktopSource, browserSource — the two channels that enumerate raw files rather than
 * querying a platform media index like Android MediaStore / iOS Photos, which already classify
 * this for us). Kept in one place so "is this a photo we show" and "is this RAW/HEIC/a video"
 * are answered identically by both.
 */
const IMAGE_EXTENSIONS = new Set([
  'jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'avif', 'heic', 'heif', 'tif', 'tiff',
]);
const RAW_EXTENSIONS = new Set([
  'raw', 'nef', 'cr2', 'cr3', 'arw', 'dng', 'orf', 'rw2', 'raf', 'srw', 'pef',
]);
const HEIC_EXTENSIONS = new Set(['heic', 'heif']);
const VIDEO_EXTENSIONS = new Set(['mp4', 'mov', 'm4v', 'avi', 'mkv', 'webm', '3gp']);

export function extensionOf(filename: string): string {
  const dot = filename.lastIndexOf('.');
  return dot === -1 ? '' : filename.slice(dot + 1).toLowerCase();
}

/** Whether a file is something the Library grid should show at all (photo or video). */
export function isSupportedMediaFile(filename: string): boolean {
  const ext = extensionOf(filename);
  return IMAGE_EXTENSIONS.has(ext) || RAW_EXTENSIONS.has(ext) || VIDEO_EXTENSIONS.has(ext);
}

export function isRawFile(filename: string): boolean {
  return RAW_EXTENSIONS.has(extensionOf(filename));
}

export function isHeicFile(filename: string): boolean {
  return HEIC_EXTENSIONS.has(extensionOf(filename));
}

export function isVideoFile(filename: string): boolean {
  return VIDEO_EXTENSIONS.has(extensionOf(filename));
}

/**
 * Whether the browser's own image decoder (`createImageBitmap`, used by the shared thumbnail
 * worker — see src/thumbnail/) can be expected to decode this format directly. RAW formats never
 * can; HEIC/HEIF support is inconsistent across engines (Safari/WebKit: yes; Chromium: no as of
 * this build). Both fall back to returning the original bytes unresized rather than failing —
 * see src/thumbnail/client.ts.
 */
export function isBrowserDecodable(filename: string): boolean {
  const ext = extensionOf(filename);
  if (RAW_EXTENSIONS.has(ext)) return false;
  if (HEIC_EXTENSIONS.has(ext)) return false;
  return IMAGE_EXTENSIONS.has(ext);
}
