export const cardStyles = {
  annual: { label: "The Annual", artwork: null },
  "record-sleeve": { label: "Record Sleeve", artwork: null },
  constellation: { label: "Constellation", artwork: null },
  "anime-chapter": { label: "Anime Chapter", artwork: "/card-art/wrapped-anime-chapter.webp" },
  doomsday: { label: "Avengers: Doomsday", artwork: "/card-art/wrapped-doomsday-background.jpg" },
  "creature-card": { label: "Creature Card", artwork: "/card-art/wrapped-creature-card.webp" },
  "after-dark": { label: "After Dark", artwork: "/card-art/wrapped-after-dark.webp" },
} as const;

export type CardStyle = keyof typeof cardStyles;
export const defaultCardStyle: CardStyle = "annual";

const artworkCache = new Map<string, Promise<HTMLImageElement>>();

export async function loadCardArtwork(style: CardStyle) {
  const path = cardStyles[style].artwork;
  if (!path) return undefined;

  let pending = artworkCache.get(path);
  if (!pending) {
    const image = new Image();
    image.src = path;
    pending = image.decode().then(() => image).catch((error: unknown) => {
      artworkCache.delete(path);
      throw error;
    });
    artworkCache.set(path, pending);
  }
  return pending;
}
