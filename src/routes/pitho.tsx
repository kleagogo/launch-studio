import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/pitho")({
  head: () => ({ meta: [{ title: "Ten posts" }] }),
  component: Launch,
});

const posts = [
  ["01", "One link per client."],
  ["02", "Send this instead."],
  ["03", "Do and don't."],
  ["04", "The mark."],
  ["05", "Ink, Paper, Signal."],
  ["06", "The voice."],
  ["07", "The type."],
  ["08", "The hub, whole."],
  ["09", "Calm."],
  ["10", "What we are not."],
];

function Launch() {
  return (
    <main className="mx-auto max-w-6xl px-5 pb-24 pt-10">
      <p className="text-xs uppercase tracking-[0.2em] text-muted">Instagram · 1080 × 1350</p>
      <h1 className="mt-3 font-display text-5xl tracking-tight">Ten, for review.</h1>
      <p className="mt-4 max-w-xl text-muted">
        Set from the hub’s own rules. Onest, Ink, Paper, Signal once. The mark is the real file.
      </p>
      <div className="mt-10 grid gap-8 sm:grid-cols-2">
        {posts.map(([n, label]) => (
          <figure key={n}>
            <img src={`/launch/post-${n}.png?v=4`} alt="" className="w-full rounded-2xl border border-line" />
            <figcaption className="mt-2 text-sm text-muted">
              {n} · {label}
            </figcaption>
          </figure>
        ))}
      </div>
    </main>
  );
}
