import { useEffect, useRef, useState } from "react";
import { line, media, type Project } from "./director";

const sentence = (s: string) => (s && !/[.!?…]$/.test(s) ? s + "." : s);
const paragraphs = (...lines: string[]) =>
  [...new Set(lines.filter(Boolean))].join("\n\n");
function draft(p: Project) {
  const brand = p.brand.trim() || "Untitled";
  const idea = p.kind === "idea",
    solo = p.stage ? p.stage === "solo" : p.tone === "Founder";
  const subject = solo ? "I’m" : "We’re",
    owner = solo ? "me" : "us";
  const focus = line(p, 0);
  const tagline =
    [focus, p.hook, p.result, p.feature, ...(p.headlines || [])].find(
      (v) => v && v !== brand && v.length <= 60,
    ) || focus;
  const intro =
    subject +
    (idea ? " exploring " : " introducing ") +
    brand +
    (p.audience ? " for " + p.audience : "") +
    ".";
  const value = paragraphs(sentence(p.feature), sentence(p.result));
  const pitch = paragraphs(
    idea ? "Early concept for feedback." : "",
    value || sentence(focus),
  );
  const question = idea
    ? "How do you handle this today? What would make you try a different approach?"
    : "What would you try first? Tell " + owner + " where you’d get stuck.";
  const action = [p.next, p.url].filter(Boolean).join(" → ");
  const signature = solo ? brand : "The " + brand + " team";
  return {
    "Product name": brand,
    Tagline: tagline,
    Description: pitch,
    "Landing page": p.url,
    "Maker comment": paragraphs(
      "Hi Product Hunt! " + intro,
      sentence(p.problem),
      value,
      question,
    ),
    "Email subject":
      (idea ? "An idea for feedback · " : "") + brand + " — " + tagline,
    "Launch email": paragraphs(
      "Hi,",
      sentence(p.problem),
      intro,
      value,
      idea || !p.url ? question : action,
      signature,
    ),
    Changelog: paragraphs(
      (idea ? "Concept · " : p.shipped ? "Released · " : "Draft · ") +
        brand +
        " — " +
        tagline,
      value,
      p.url,
    ),
  };
}
type Copy = ReturnType<typeof draft>;
const limits: Partial<Record<keyof Copy, number>> = {
  "Product name": 40,
  Tagline: 60,
  Description: 500,
};
function save(url: string, name: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
}
function Thumbnail({ p }: { p: Project }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);
  const [ready, setReady] = useState(false);
  const { brand, ground, accent, logo, typeface } = p;
  useEffect(() => {
    let stale = false;
    setReady(false);
    async function render() {
      const { logo: mark } = await media({ ...p, screens: [] });
      await document.fonts.ready;
      if (stale || !ref.current) return;
      const c = ref.current.getContext("2d")!;
      c.fillStyle = ground;
      c.fillRect(0, 0, 240, 240);
      if (mark && mark.width && mark.height) {
        const size = 192 / Math.max(mark.width, mark.height);
        const w = mark.width * size,
          h = mark.height * size;
        c.drawImage(mark, (240 - w) / 2, (240 - h) / 2, w, h);
        setFallback(false);
      } else {
        const rgb = accent
          .match(/[\da-f]{2}/gi)
          ?.map((v) => parseInt(v, 16)) || [0, 0, 0];
        c.fillStyle = accent;
        c.beginPath();
        c.arc(120, 120, 93, 0, Math.PI * 2);
        c.fill();
        c.fillStyle =
          rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114 > 140
            ? "#111"
            : "#fff";
        c.font = '600 106px "' + (typeface || "Onest") + '", sans-serif';
        c.textBaseline = "middle";
        c.textAlign = "center";
        const tokens = brand.trim().split(/\s+/);
        const initials =
          tokens.length > 1
            ? tokens
                .slice(0, 2)
                .map((s) => Array.from(s)[0])
                .join("")
            : Array.from(brand.trim()).slice(0, 1).join("");
        c.fillText(initials.toUpperCase() || "?", 120, 124, 145);
        setFallback(true);
      }
      setReady(true);
    }
    void render();
    return () => {
      stale = true;
    };
  }, [brand, ground, accent, logo, typeface]);
  return (
    <div className="bar">
      <canvas
        width={240}
        height={240}
        style={{ width: 96, height: 96, opacity: ready ? 1 : 0 }}
        aria-label={brand + " thumbnail"}
        ref={ref}
      />
      <div>
        <button
          disabled={!ready}
          onClick={() =>
            save(ref.current!.toDataURL(), brand + "-thumbnail.png")
          }
        >
          Save thumbnail
        </button>
        <p>
          240 × 240 PNG · {fallback ? "Suggested monogram" : "Project logo"}
        </p>
      </div>
    </div>
  );
}
function PackEditor({ p, initial }: { p: Project; initial: Copy }) {
  const [copy, setCopy] = useState(initial);
  const checklist = [
    p.kind === "idea"
      ? "Collect early feedback and confirm a working product before scheduling."
      : "Test the landing page and the full signup flow in a signed-out browser.",
    ...(p.goal ? ["Choose a way to measure the launch goal · " + p.goal] : []),
    "Check the name, tagline, description and pricing. Choose relevant Product Hunt topics.",
    "Confirm claims and media rights. Check the thumbnail and all three gallery images on mobile.",
    "Add the makers and demo link. Verify the launch date and time zone.",
    "Publish the maker comment and answer questions. Send the email to subscribers.",
    "Review visits, signups and replies. Record the strongest objection for the next campaign.",
  ];
  const [checked, check] = useState<boolean[]>([]);
  const labels = Object.keys(initial) as (keyof Copy)[];
  const errors = labels.filter((k) => limits[k] && copy[k].length > limits[k]!);
  const exportText = () => {
    const body =
      labels.map((k) => [k, copy[k]].join("\n")).join("\n\n") +
      "\n\nLaunch checklist\n" +
      checklist
        .map((task, i) => (checked[i] ? "[x] " : "[ ] ") + task)
        .join("\n");
    const url = URL.createObjectURL(
      new Blob([body], { type: "text/plain;charset=utf-8" }),
    );
    save(url, p.brand + "-launch.txt");
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  function field(key: keyof Copy) {
    const attrs = {
      value: copy[key],
      onChange: (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) => setCopy({ ...copy, [key]: e.target.value }),
    };
    return (
      <label key={key} style={{ textTransform: "none", alignContent: "start" }}>
        {key}
        {limits[key] ? " · " + copy[key].length + "/" + limits[key] : ""}
        {["Product name", "Tagline", "Landing page", "Email subject"].includes(
          key,
        ) ? (
          <input {...attrs} />
        ) : (
          <textarea
            {...attrs}
            style={{ minHeight: key === "Description" ? 110 : 180 }}
          />
        )}
      </label>
    );
  }
  return (
    <div>
      <div className="bar">
        <h1>Product Hunt launch kit</h1>
        <button onClick={exportText}>Save all copy</button>
      </div>
      <p>
        Review drafts before publishing. Save edits before switching channels,
        projects or changing the brief.
      </p>
      {p.kind === "idea" && (
        <p>
          Concept preview for feedback. Confirm availability before launching.
        </p>
      )}
      <Thumbnail p={p} />
      <div className="fields">{labels.slice(0, 4).map(field)}</div>
      {errors.length > 0 && (
        <p role="alert">
          Shorten the following before publishing · {errors.join(", ")}
        </p>
      )}
      {!/^https:\/\//i.test(copy["Landing page"]) && (
        <p>Enter a public HTTPS landing page.</p>
      )}
      {field("Maker comment")}
      <details>
        <summary>Launch email</summary>
        {field("Email subject")}
        {field("Launch email")}
      </details>
      <details>
        <summary>Changelog</summary>
        {!p.shipped && <p>Confirm the release before using this draft.</p>}
        {field("Changelog")}
      </details>
      <details>
        <summary>
          Launch checklist · {checked.filter(Boolean).length}/{checklist.length}
        </summary>
        {checklist.map((task, i) => (
          <label
            key={task}
            style={{
              display: "flex",
              alignItems: "baseline",
              margin: "10px 0",
              textTransform: "none",
            }}
          >
            <input
              type="checkbox"
              checked={!!checked[i]}
              onChange={(e) => {
                const next = [...checked];
                next[i] = e.target.checked;
                check(next);
              }}
            />
            {task}
          </label>
        ))}
      </details>
    </div>
  );
}
export default function LaunchPack({ p }: { p: Project }) {
  const initial = draft(p);
  return (
    <PackEditor
      key={JSON.stringify([initial, p.goal])}
      p={p}
      initial={initial}
    />
  );
}
