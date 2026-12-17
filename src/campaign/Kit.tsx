import { useState } from "react";
import posts from "./kit.json";
import listing from "./listing.txt?raw";
const base =
  "https://raw.githubusercontent.com/kleagogo/launch-studio/86ee8b7f2b3e6bcca6ccf29c95b5c81ee6234541/public/kit/";
export default function Kit() {
  const [tab, go] = useState("Instagram");
  const [copy, set] = useState(posts.map((p) => p.caption));
  const [ph, edit] = useState(listing);
  const [error, warn] = useState("");
  const hunt = tab === "Product Hunt";
  async function save(file: string) {
    try {
      const r = await fetch(base + file);
      if (!r.ok) throw Error();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await r.blob());
      a.download = file;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    } catch {
      warn("Could not save this file. Open the asset directly instead.");
    }
  }
  return (
    <div className="campaign launchKit">
      <div className="campaignHead">
        <div>
          <p>Pitho &nbsp; / &nbsp; Client handoff</p>
          <h1>Launch kit</h1>
        </div>
        <a href="https://app.pitho.io/demo" target="_blank" rel="noreferrer">
          Explore the live demo ↗
        </a>
      </div>
      <div className="modebar">
        {["Instagram", "X", "LinkedIn", "Film", "Product Hunt"].map((t) => (
          <button
            key={t}
            aria-pressed={tab === t}
            onClick={() => {
              go(t);
              warn("");
            }}
          >
            {t}
          </button>
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      {tab === "Film" ? (
        <>
          <video
            src={base + "pitho.mp4"}
            controls
            playsInline
            preload="metadata"
            poster={base + "Gallery-1.png"}
            aria-label="Pitho launch film"
            style={{ width: "100%", maxWidth: 960 }}
          />
          <div className="buttons">
            <button onClick={() => save("pitho.mp4")}>Save MP4</button>
            <a href={base + "pitho.mp4"} target="_blank" rel="noreferrer">
              Open film ↗
            </a>
            24 seconds · 1280 × 720 · Silent
          </div>
        </>
      ) : (
        <>
          {hunt && (
            <div className="outputs">
              <div>
                <h2>Submission draft</h2>
                <textarea
                  aria-label="Product Hunt listing"
                  value={ph}
                  onChange={(e) => edit(e.target.value)}
                />
                <div className="buttons">
                  <a
                    download="product-hunt.txt"
                    href={
                      "data:text/plain;charset=utf-8," + encodeURIComponent(ph)
                    }
                  >
                    Save launch notes
                  </a>
                </div>
              </div>
              <aside>
                <img alt="Pitho icon" width={94} src={base + "icon.png"} />
                <div className="buttons">
                  <button onClick={() => save("icon.png")}>
                    Save 240 px logo
                  </button>
                </div>
                <p>
                  Confirm maker details, pricing and date. Add a hosted video
                  URL if using the film.
                </p>
                <a
                  href="https://help.producthunt.com/en/articles/17834537-4-build-your-product-page"
                  target="_blank"
                  rel="noreferrer"
                >
                  Submission guide ↗
                </a>
              </aside>
            </div>
          )}
          <section>
            {posts.map(
              (post, i) =>
                post.channel === (hunt ? "Gallery" : tab) && (
                  <article key={post.file}>
                    <a href={base + post.file} target="_blank" rel="noreferrer">
                      <img
                        style={{ borderRadius: 7, width: "100%" }}
                        src={base + post.file}
                        alt={post.title}
                      />
                    </a>
                    <div className="buttons">
                      <button onClick={() => save(post.file)}>Save PNG</button>
                      <a
                        href={
                          "https://app.pitho.io/demo?section=" + post.section
                        }
                        target="_blank"
                        rel="noreferrer"
                      >
                        See in demo ↗
                      </a>
                    </div>
                    {!hunt && (
                      <>
                        <textarea
                          style={{ minHeight: 215 }}
                          aria-label={post.file + " caption"}
                          value={copy[i]}
                          onChange={(e) =>
                            set(
                              copy.map((s, j) =>
                                i === j ? e.target.value : s,
                              ),
                            )
                          }
                        />
                        <p>{copy[i].length} characters</p>
                      </>
                    )}
                  </article>
                ),
            )}
          </section>
          {!hunt && (
            <div className="buttons">
              <a
                download={tab + "-captions.txt"}
                href={
                  "data:text/plain;charset=utf-8," +
                  encodeURIComponent(
                    posts
                      .map((p, i) =>
                        p.channel === tab ? p.file + "\n" + copy[i] : "",
                      )
                      .filter(Boolean)
                      .join("\n\n"),
                  )
                }
              >
                Save three captions
              </a>
            </div>
          )}
        </>
      )}
    </div>
  );
}
