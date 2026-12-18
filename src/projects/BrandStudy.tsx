import type { Concept, Review } from "./agents";
import { dark } from "./identity";
export type Study = { url: string; image: string };
export type Board = {
  idea: Concept;
  images: string[];
  tiles: string[];
  site: boolean;
  review?: Review;
  source?: Study;
  changed?: boolean;
};
export function BrandStudy({ board }: { board: Board }) {
  const { idea: v, images, tiles, source, site } = board;
  return (
    <>
      <img src={images[0]} alt={v.headline} />
      <h2>{v.name}</h2>
      <strong>{v.proposition}</strong>
      <p>{v.reason}</p>
      <div className="visualStrip">
        {tiles.map((url, i) => (
          <img key={i} src={url} alt={i ? v.scenes[i - 1] : v.scene} />
        ))}
      </div>
      <div className="toneStrip">
        {[v.ground, v.accent, dark(v.ground) ? "#ffffff" : "#101010"].map(
          (color, i) => (
            <span
              key={i}
              style={{
                background: color,
                color: dark(color) ? "white" : "black",
              }}
            >
              {color}
            </span>
          ),
        )}
      </div>
      <details className="identityDetails">
        <summary>Explore this identity</summary>
        <h4>Voice</h4>
        <p>{v.voice}</p>
        <h4>Typography</h4>
        <div
          style={{
            fontFamily: v.typeface,
            fontSize: "1.65rem",
            letterSpacing: "-.04em",
          }}
        >
          {v.headline}
        </div>
        <p style={{ fontFamily: v.bodyFace }}>
          {v.typeface} for headlines · {v.bodyFace} for supporting text
        </p>
        <h4>Art direction</h4>
        <p>{v.style}</p>
        <p>{v.composition}</p>
        {source && (
          <>
            <h4>Reference study</h4>
            <a href={source.url} target="_blank" rel="noreferrer">
              <img src={source.image} alt="Library reference" />
              {new URL(source.url).hostname} ↗
            </a>
            <p>{v.lesson}</p>
          </>
        )}
        <h4>Social applications</h4>
        <img src={images[1]} alt={v.lines[0]} />
        <img src={images[2]} alt={v.lines[1]} />
        {site && <small>Includes imagery from the imported site.</small>}
        <h4>Motion</h4>
        <p>{v.motion}</p>
        {board.review && (
          <>
            <h4>
              {board.changed ? "Revised · " : ""}Critique · {board.review.score}
              /100
            </h4>
            <p>{board.review.fix}</p>
          </>
        )}
      </details>
    </>
  );
}
