// Cloudinary URL helpers.
// Contentful stores full Cloudinary delivery URLs, sometimes with their own
// transformations (crops, named transforms). We chain our delivery params
// AFTER whatever is already there (just before the version segment), so the
// artist's crop runs first and our resize/format/quality runs last. Cloudinary
// picks the format (AVIF/WebP) and Vercel's image optimizer is never involved.

const UPLOAD = '/image/upload/';
const VERSION = /(^|\/)(v\d+\/)/;

export function withTransform (src, transform) {
  if (!src || !src.includes(UPLOAD)) return src;
  const [base, rest] = src.split(UPLOAD);
  const match = rest.match(VERSION);
  if (!match) return `${base}${UPLOAD}${transform}/${rest}`;
  const at = match.index + match[1].length;
  return `${base}${UPLOAD}${rest.slice(0, at)}${transform}/${rest.slice(at)}`;
}

// cs_srgb converts every image to sRGB and drops its embedded colour profile.
// Photos exported from iPhone Photos can carry an "Apple Wide Color Sharing
// Profile"; Cloudinary copies it into each resized file (18 KB on a 24px
// placeholder), and iPhone Safari fails to draw the JPEG XL it serves them,
// leaving the card blank or black.
const COLOR = 'cs_srgb';

// next/image loader: one URL per srcset width.
export function cloudinaryLoader ({ src, width, quality }) {
  return withTransform(src, `${COLOR},f_auto,c_limit,w_${width},q_${quality || 'auto'}`);
}

// A ~24px, heavily blurred copy (about 100 bytes as JPEG XL, 3 KB as WebP)
// used as the card's background while the real image loads.
export function placeholderUrl (src) {
  return withTransform(src, `${COLOR},f_auto,c_limit,w_24,e_blur:400,q_30`);
}
