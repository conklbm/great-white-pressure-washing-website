/**
 * Job photos on the lead form. Shared by the browser (shrink) and the API
 * (validate), so both sides agree on the limits.
 *
 * Photos travel as base64 JPEGs inside the normal lead JSON. The limits exist
 * because Vercel rejects request bodies over 4.5 MB: 4 photos x 700 KB is
 * about 3.7 MB once base64-encoded.
 */
export const MAX_PHOTOS = 4;
const MAX_PHOTO_BYTES = 700_000;
const MAX_BASE64_CHARS = Math.ceil(MAX_PHOTO_BYTES / 3) * 4;

/** Tried in order until the photo fits. [longest side in px, JPEG quality] */
const SHRINK_STEPS: Array<[number, number]> = [
  [1600, 0.8],
  [1600, 0.6],
  [1200, 0.6],
  [1000, 0.5],
];

/**
 * Browser only. Returns a base64 JPEG (no data: prefix). Redrawing also drops
 * the photo's EXIF data, including GPS. Throws if the file can't be decoded.
 */
export async function shrinkPhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();

    for (const [maxSide, quality] of SHRINK_STEPS) {
      const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");
      ctx.fillStyle = "#fff"; // transparent PNGs would otherwise turn black
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const base64 = canvas.toDataURL("image/jpeg", quality).split(",")[1] ?? "";
      if (isValidPhoto(base64)) return base64;
    }
    throw new Error("Photo too large");
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** True for a base64 JPEG within the size limit ("/9j/" = JPEG magic bytes). */
export function isValidPhoto(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= MAX_BASE64_CHARS &&
    value.startsWith("/9j/") &&
    /^[A-Za-z0-9+/]+={0,2}$/.test(value)
  );
}
