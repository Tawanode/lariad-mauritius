export interface RoomGallerySourceImage {
  src: string;
  alt: string;
  caption?: string | null;
}

/**
 * Deduplicates room gallery images by trimmed URL while preserving order
 * (so the featured hero image remains first followed by CMS-ordered images).
 * Preserves the first non-empty alt text and caption if duplicates exist.
 */
export function dedupeRoomGalleryImages<T extends RoomGallerySourceImage>(
  images: ReadonlyArray<T | null | undefined>
): T[] {
  const result: T[] = [];
  const indexByUrl = new Map<string, number>();

  for (const item of images) {
    if (!item) continue;
    const url = item.src?.trim();
    if (!url) continue;

    const existingIdx = indexByUrl.get(url);
    if (existingIdx !== undefined) {
      const existing = result[existingIdx];
      const nextCaption =
        existing.caption?.trim() || item.caption?.trim() || null;
      const nextAlt = existing.alt?.trim() || item.alt?.trim() || "";
      result[existingIdx] = {
        ...existing,
        alt: nextAlt,
        caption: nextCaption,
      };
      continue;
    }

    indexByUrl.set(url, result.length);
    result.push({
      ...item,
      src: url,
      alt: item.alt?.trim() ?? "",
      caption: item.caption?.trim() || null,
    });
  }

  return result;
}
