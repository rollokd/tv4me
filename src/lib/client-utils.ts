export function prettyDate(date: string) {
  return new Date(date).toLocaleDateString();
}
// TMDB serves fixed widths; pick the smallest that covers 2x the rendered width.
const TMDB_WIDTHS = [92, 154, 185, 342, 500, 780] as const;

export const imageLoader = ({ src, width }: { src: string; width?: number }) => {
  const target = (width ?? 500) * 2;
  const size = TMDB_WIDTHS.find((w) => w >= target);
  return `https://image.tmdb.org/t/p/${size ? `w${size}` : "original"}${src}`;
};
