import type { Concept, Review } from "./agents";
export type Vote = {
  brand: string;
  style: string;
  typeface: string;
  layout: string;
  liked: boolean;
};
export function remember(
  history: Vote[],
  brand: string,
  idea: Concept,
  liked: boolean,
) {
  const { style, typeface, layout } = idea;
  const previous = history.find((v) => v.brand === brand && v.style === style);
  const rest = history.filter((v) => v !== previous);
  if (previous?.liked !== liked)
    rest.unshift({ brand, style, typeface, layout, liked });
  return rest.slice(0, 40);
}
export function taste(history: Vote[], brand: string) {
  return history
    .slice()
    .sort((a, b) => Number(b.brand === brand) - Number(a.brand === brand))
    .slice(0, 4)
    .map((v) => [
      v.brand === brand ? "this brand" : "general",
      v.liked ? "prefer" : "avoid",
      v.style.slice(0, 95),
      v.typeface,
      v.layout,
    ]);
}
export function weak(reviews: Review[], art: string[]) {
  return reviews.flatMap((v, i) =>
    v.score < 85 || v.repetitive || art.indexOf(art[i]) !== i ? [i] : [],
  );
}
export function improve(old: Review, next: Review, duplicate: boolean) {
  return (
    !next.repetitive && (duplicate || old.repetitive || next.score > old.score)
  );
}
