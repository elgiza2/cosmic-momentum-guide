/** Preview kind: which files open in the media lightbox (images/videos) and
 *  which open on the dedicated file preview page (everything else).
 *  Kind comes from the MIME first — the agent's names often have no
 *  extension — and from the file name second. SVG is an image (it renders
 *  in an <img>); HTML is a document and goes to the preview page. */

const IMAGE_EXT = /\.(png|jpe?g|gif|webp|svg|avif)$/i;
const VIDEO_EXT = /\.(mp4|webm|mov|m4v|ogv)$/i;

export function isImageFile(name: string, mime?: string): boolean {
  return (mime || "").startsWith("image/") || IMAGE_EXT.test(name || "");
}

export function isVideoFile(name: string, mime?: string): boolean {
  return (mime || "").startsWith("video/") || VIDEO_EXT.test(name || "");
}

export function isMediaFile(name: string, mime?: string): boolean {
  return isImageFile(name, mime) || isVideoFile(name, mime);
}
