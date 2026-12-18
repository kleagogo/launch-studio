import { useState } from "react";
export function Palette({ apply }: { apply: (a: string, b: string) => void }) {
  const [palette, set] = useState<string[]>([]),
    [error, warn] = useState("");
  async function sample(file: File) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = c.height = 72;
      const ctx = c.getContext("2d")!;
      ctx.drawImage(img, 0, 0, 72, 72);
      const pixels = ctx.getImageData(0, 0, 72, 72).data;
      const map = new Map<number, number[]>();
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i + 3] < 210) continue;
        const key =
          (pixels[i] >> 5) * 64 +
          (pixels[i + 1] >> 5) * 8 +
          (pixels[i + 2] >> 5);
        const group = map.get(key) || [0, 0, 0, 0];
        for (let j = 0; j < 3; j++) group[j] += pixels[i + j];
        group[3]++;
        map.set(key, group);
      }
      const colors = [...map.values()]
        .sort((a, b) => b[3] - a[3])
        .map((x) => x.slice(0, 3).map((v) => Math.round(v / x[3])));
      const distinct: number[][] = [];
      for (const rgb of colors)
        if (
          !distinct.some(
            (v) => Math.hypot(...v.map((n, j) => n - rgb[j])) < 80,
          ) &&
          distinct.length < 6
        )
          distinct.push(rgb);
      if (distinct.length < 2) throw Error();
      const hex = distinct.map(
        (row) => "#" + row.map((n) => n.toString(16).padStart(2, "0")).join(""),
      );
      set(hex);
      warn("");
    } catch {
      warn("Try an image with more contrast.");
      set([]);
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  return (
    <details>
      <summary>Learn colors from a reference you love</summary>
      <p>
        Choose a brand board, ad or design you like. Only sampled colors are
        kept. Select the accent to pair with the dominant background.
      </p>
      <input
        aria-label="Color reference"
        type="file"
        accept="image/*"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void sample(f);
        }}
      />
      <div className="bar">
        {palette.map((v, i) => (
          <button key={v} disabled={!i} onClick={() => apply(palette[0], v)}>
            <span
              style={{ background: v, width: 30, height: 30, borderRadius: 6 }}
            />
            {i ? v : "Background " + v}
          </button>
        ))}
      </div>
      {error}
    </details>
  );
}
