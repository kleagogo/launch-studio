import { sources } from "./sources";
import { useEffect, useRef, useState } from "react";
import { render } from "./art";
import { asset, frame, media, line, type Project } from "./director";
type Assets = Awaited<ReturnType<typeof media>>;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const rise = (x: number) => 1 - (1 - clamp(x)) ** 3;

// Keep the first question on screen longer when the proposition is still an idea.
function editPoints(p: Project) {
  const opening =
    (sources.find((s) => s.id === p.reference)?.opening ??
      [6.5, 5, 4][p.route]) + (p.kind === "idea" ? 1 : 0);
  return [0, opening, opening + 10.5, [25, 26, 26.5][p.route], 30];
}
async function artImage(p: Project) {
  if (!p.direction || !p.artUrl) return null;
  const im = new Image();
  im.crossOrigin = "anonymous";
  im.referrerPolicy = "no-referrer";
  im.src = p.artUrl;
  try {
    await im.decode();
    return im;
  } catch {
    return null;
  }
}
function sequence(
  c: HTMLCanvasElement,
  p: Project,
  m: Assets,
  im: HTMLImageElement | null,
  footage: HTMLVideoElement,
) {
  const shot = document.createElement("canvas");
  const w = (c.width = 1600),
    h = (c.height = 900);
  const dc = c.getContext("2d")!,
    cuts = editPoints(p),
    idea = p.kind === "idea";
  const dark = (color: string) =>
    0.299 * parseInt(color.slice(1, 3), 16) +
      0.587 * parseInt(color.slice(3, 5), 16) +
      0.114 * parseInt(color.slice(5, 7), 16) <
    139;
  const fg = dark(p.ground) ? "#fff" : "#101010";
  const route = p.route;
  const titles = [0, 1, 2].map((j) => line(p, j) || p.brand);
  const font = p.typeface
    ? p.typeface + ", sans-serif"
    : route === 0
      ? "Georgia, serif"
      : route === 1
        ? "monospace"
        : "Onest, sans-serif";
  function caption(
    text: string,
    x: number,
    y: number,
    width: number,
    size: number,
    color = fg,
  ) {
    dc.fillStyle = color;
    dc.textBaseline = "middle";
    dc.textAlign = "left";
    dc.font = "500 " + size + "px " + font;
    dc.letterSpacing = (route === 1 ? 0 : -size * 0.04) + "px";
    const fit = Math.min(1, width / Math.max(dc.measureText(text).width, 1));
    dc.font = "500 " + size * fit + "px " + font;
    dc.letterSpacing = (route === 1 ? 0 : -size * 0.04 * fit) + "px";
    dc.fillText(text, x, y, width);
  }
  return (time: number) => {
    const i = time < cuts[1] ? 0 : time < cuts[2] ? 1 : time < cuts[3] ? 2 : 3;
    const elapsed = time - cuts[i],
      duration = cuts[i + 1] - cuts[i],
      u = clamp(elapsed / duration);
    dc.save();
    dc.fillStyle = p.ground;
    dc.fillRect(0, 0, w, h);
    if (i === 3) {
      const inPoint = rise(elapsed * 1.6);
      const centered = route === 1;
      const x = centered ? 230 : 98;
      dc.globalAlpha = inPoint;
      dc.translate(0, (1 - inPoint) * 64);
      const cta = idea ? "Would you use this?" : p.next;
      const link = p.url.replace(/^https?:\/\//, "").replace(/\/$/, "");
      dc.fillStyle = p.accent;
      dc.fillRect(x, 187, (w - 2 * x) * inPoint, route === 2 ? 18 : 4);
      if (m.logo) {
        const scale = Math.min((w - 2 * x) / m.logo.width, 210 / m.logo.height);
        dc.drawImage(
          m.logo,
          x,
          265,
          m.logo.width * scale,
          m.logo.height * scale,
        );
      } else caption(p.brand, x, 363, w - x * 2, 216);
      dc.globalAlpha = rise((elapsed - 0.24) * 2);
      caption(cta, x, 600, w - 2 * x, 78);
      caption(link || p.audience, x, 710, w - 2 * x, 46);
    } else {
      render(shot, { ...p, headlines: titles }, m, i, 1, u, im ?? undefined);
      const entrance = rise(elapsed / (route === 2 ? 0.52 : 1.04)),
        out = rise((elapsed - duration + 0.38) / 0.38);
      if (route === 0) {
        // A slow pull back followed by a horizontal page turn.
        const s = 1.07 - 0.07 * u;
        dc.save();
        dc.beginPath();
        dc.rect(0, 0, w * entrance, h);
        dc.clip();
        dc.drawImage(
          shot,
          -w * (s - 1) * 0.5,
          -h * (s - 1) * 0.38,
          w * s,
          h * s,
        );
        dc.restore();
        dc.fillStyle = p.accent;
        dc.fillRect(w * entrance, 0, w * (1 - entrance), h);
        dc.fillRect(0, 0, w * out, h);
      } else if (route === 1) {
        // Expand each new composition out of a moving point.
        dc.save();
        const x = (i === 1 ? 0.3 : 0.7) * w;
        dc.beginPath();
        dc.arc(x, h * 0.5, w * 0.8 * entrance, 0, Math.PI * 2);
        dc.clip();
        dc.drawImage(shot, 0, 0, w, h);
        dc.restore();
        dc.lineWidth = 7;
        dc.strokeStyle = p.accent;
        dc.stroke();
        if (out) {
          dc.fillStyle = p.ground;
          dc.fillRect(0, h * (1 - out), w, h * out);
        }
      } else {
        // Stagger type and image strips on separate beats.
        for (let band = 0; band < 6; band++) {
          const enter = rise((elapsed - 0.052 * band) * 3.1);
          const bY = (h / 6) * band;
          dc.drawImage(
            shot,
            0,
            (shot.height * band) / 6,
            shot.width,
            shot.height / 6,
            (band % 2 ? 1 : -1) * w * (1 - enter),
            bY,
            w,
            h / 6 + 0.5,
          );
        }
      }
      if (i === 0 && idea && elapsed < 1.6) {
        const reveal = rise((elapsed - 1.08) * 2);
        dc.fillStyle = p.ground;
        dc.fillRect(0, 0, w, h * (1 - reveal));
        dc.globalAlpha = 1 - reveal;
        caption("What if?", 96, 423, w - 192, 230);
        caption(
          p.audience ? "For " + p.audience : p.brand,
          102,
          654,
          w - 204,
          62,
        );
      }
      if (
        i === 1 &&
        footage.src &&
        elapsed >= 1.55 &&
        footage.readyState >= 2
      ) {
        const shown = elapsed - 1.55,
          move = rise(shown * 2.7);
        dc.save();
        dc.globalAlpha = move;
        dc.fillStyle = p.ground;
        dc.fillRect(0, 0, w, h);
        const scale = Math.min(
          (w - 140) / footage.videoWidth,
          (h - 188) / footage.videoHeight,
        );
        const b = footage.videoWidth * scale,
          d = footage.videoHeight * scale;
        dc.translate(
          (1 - move) * (route === 2 ? w : 0),
          (1 - move) * (route === 0 ? 62 : 0),
        );
        caption(titles[1], 70, 78, w - 140, 59);
        dc.beginPath();
        dc.roundRect((w - b) * 0.5, 143, b, d, 16);
        dc.clip();
        dc.drawImage(footage, (w - b) * 0.5, 143, b, d);
        dc.restore();
      }
    }
    dc.restore();
  };
}

function Demo({
  change,
  disabled,
  source,
  busy,
}: {
  change: (value: string) => void;
  disabled: boolean;
  source: string;
  busy: (active: boolean) => void;
}) {
  const [supported, support] = useState(false),
    [state, set] = useState(""),
    [error, report] = useState("");
  const cancel = useRef(() => {});
  useEffect(() => {
    support(
      !!navigator.mediaDevices?.getDisplayMedia && !!window.MediaRecorder,
    );
    return () => cancel.current();
  }, []);
  async function capture() {
    report("");
    set("Choose a tab");
    busy(true);
    let disposed = false,
      stream: MediaStream | undefined,
      recorder: MediaRecorder | undefined,
      timer = 0;
    function release() {
      window.clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    }
    cancel.current = () => {
      disposed = true;
      if (recorder?.state === "recording") recorder.stop();
      release();
    };
    function finish() {
      release();
      busy(false);
      set("");
    }
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      if (disposed) {
        release();
        return;
      }
      const chunks: Blob[] = [];
      const r = new MediaRecorder(stream);
      recorder = r;
      r.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data);
      };
      r.onerror = () => {
        if (!disposed) {
          disposed = true;
          finish();
          report("Capture failed. Choose a video file instead.");
        }
      };
      r.onstop = () => {
        if (disposed) return;
        finish();
        if (chunks.length)
          change(URL.createObjectURL(new Blob(chunks, { type: r.mimeType })));
        else report("No frames recorded. Try again.");
      };
      function end() {
        if (r.state === "recording") r.stop();
        release();
      }
      stream.getVideoTracks()[0].onended = end;
      r.start();
      timer = window.setTimeout(end, 9000);
      set("Recording");
    } catch {
      if (!disposed) {
        finish();
        report(
          "Capture unavailable or cancelled. You can choose a local video.",
        );
      }
    }
  }
  return (
    <details>
      <summary>Add a real product demo</summary>
      <p>
        The middle scene plays up to nine seconds without audio. Choose a
        public-facing tab without sensitive information. Footage stays in this
        tab.
      </p>
      <div className="bar">
        <input
          aria-label="Demo video"
          type="file"
          accept="video/*"
          disabled={disabled || !!state}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              change(URL.createObjectURL(file));
              report("");
            }
            e.target.value = "";
          }}
        />
        {supported ? (
          <button disabled={disabled || !!state} onClick={capture}>
            Record 9 seconds
          </button>
        ) : (
          <p>Tab capture unavailable here. Use a video file.</p>
        )}
        {state && <span role="status">{state}…</span>}
        {state && (
          <button
            onClick={() => {
              cancel.current();
              set("");
              busy(false);
            }}
          >
            Cancel capture
          </button>
        )}
        {source && (
          <button
            disabled={disabled || !!state}
            onClick={() => {
              change("");
              report("");
            }}
          >
            Remove demo
          </button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {source && (
        <video
          controls
          muted
          playsInline
          src={source}
          onError={() =>
            report("This file cannot play here. Choose MP4 or WebM.")
          }
        />
      )}
    </details>
  );
}
export default function Film({ p }: { p: Project }) {
  const [demo, choose] = useState(""),
    [recording, busy] = useState(false),
    [error, report] = useState("");
  useEffect(
    () => () => {
      if (demo) URL.revokeObjectURL(demo);
    },
    [demo],
  );
  const ref = useRef<HTMLCanvasElement>(null),
    [status, set] = useState(""),
    [src, url] = useState(""),
    stop = useRef(() => {});
  useEffect(
    () => () => {
      stop.current();
      if (src) URL.revokeObjectURL(src);
    },
    [src],
  );
  async function play() {
    report("");
    set("Preparing footage…");
    const c = ref.current!,
      eye = document.createElement("video"),
      footage = document.createElement("video");
    let done = false,
      id = 0,
      ctx: AudioContext | undefined,
      rec: MediaRecorder | undefined,
      stream: MediaStream | undefined;
    stop.current = () => {
      done = true;
      cancelAnimationFrame(id);
      eye.pause();
      footage.pause();
      if (rec?.state === "recording") rec.stop();
      stream?.getTracks().forEach((t) => t.stop());
      if (ctx?.state !== "closed") void ctx?.close();
      set("");
    };
    try {
      ctx = new AudioContext();
      await ctx.resume();
      if (done) return;
      const [m, artwork] = await Promise.all([media(p), artImage(p)]);
      if (done) return;
      if (demo && !p.eye) {
        footage.muted = true;
        footage.playsInline = true;
        footage.src = demo;
        await footage.play();
        footage.pause();
        footage.currentTime = 0;
        if (done) return;
      }
      if (p.eye && !p.direction) {
        eye.crossOrigin = "anonymous";
        eye.muted = true;
        eye.playsInline = true;
        eye.src = asset("eye.mp4");
        await eye.play();
      }
      if (done) {
        eye.pause();
        footage.pause();
        return;
      }
      const draw = p.direction
        ? sequence(c, p, m, artwork, footage)
        : (t: number) => frame(c, p, m, 0, 1, t, eye);
      draw(0);
      const bus = ctx.createMediaStreamDestination();
      const chunks: Blob[] = [];
      if (window.MediaRecorder && c.captureStream) {
        stream = c.captureStream(30);
        stream.addTrack(bus.stream.getAudioTracks()[0]);
        rec = new MediaRecorder(stream, { videoBitsPerSecond: 6500000 });
        rec.ondataavailable = (e) => chunks.push(e.data);
        rec.onstop = () => {
          if (!done)
            url(URL.createObjectURL(new Blob(chunks, { type: rec!.mimeType })));
        };
        rec.start();
      }
      function tone(
        at: number,
        hz: number,
        d: number,
        level: number,
        wave: OscillatorType = "sine",
        glide = 0.75,
      ) {
        const a = ctx!,
          o = a.createOscillator(),
          v = a.createGain(),
          t = a.currentTime + at;
        o.type = wave;
        o.frequency.setValueAtTime(hz, t);
        o.frequency.exponentialRampToValueAtTime(hz * glide, t + d);
        v.gain.setValueAtTime(0, t);
        v.gain.linearRampToValueAtTime(level, t + 0.015);
        v.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(v);
        v.connect(bus);
        v.connect(a.destination);
        o.start(t);
        o.stop(t + d);
      }
      if (p.direction) {
        // A brand-specific tonal center and a suspended ending for early concepts.
        const seed = Array.from(p.brand).reduce(
          (a, s) => a + s.charCodeAt(0),
          0,
        );
        const base = 110 * 2 ** ((seed % 7) / 12);
        const notes = [1, 1.5, p.kind === "idea" ? 2.25 : 2.5, 3];
        const cuts = editPoints(p);
        for (let i = 0; i < 4; i++) {
          const start = cuts[i],
            length = cuts[i + 1] - start;
          if (p.route === 0) {
            notes.forEach((v, j) =>
              tone(
                start + j * 0.34,
                base * v,
                Math.min(length, 4.2),
                0.052,
                "sine",
                1,
              ),
            );
            tone(start + length * 0.68, base * 4, 1.3, 0.018, "sine", 1);
          } else if (p.route === 1) {
            for (let j = 0; j < length * 2; j++) {
              const ratio = notes[(j + i) % 4];
              tone(
                start + j * 0.5,
                base * (j % 4 ? ratio : 0.5),
                j % 4 ? 0.24 : 0.6,
                0.044,
                "triangle",
                1,
              );
            }
          } else {
            const count =
              i === 3 ? 2 : Math.min(10, line(p, i).split(/\s+/).length);
            tone(start, base, 0.42, 0.12, "sine", 0.34);
            for (let j = 0; j < count; j++) {
              tone(
                start + 0.055 * j,
                base * (4 + (j % 3)),
                0.08,
                0.025,
                "triangle",
                0.4,
              );
            }
            if (length > 5)
              tone(start + length * 0.48, base * 1.5, 0.67, 0.075);
          }
        }
      } else {
        tone(0, 110, 3, 0.14);
        if (p.eye)
          for (let j = 0; j < 28; j++)
            tone(3 + 6 * Math.sqrt(j / 28), 300 + j * 32, 0.1, 0.036);
        for (const beat of p.eye
          ? [11, 12, 16.67, 21.33, 26]
          : [0, 8.67, 17.33, 26])
          [130.81, 196, 329.63].forEach((hz, j) =>
            tone(beat + j * 0.12, hz, 3 - j * 0.4, 0.09),
          );
      }
      const cueIn = p.direction ? editPoints(p)[1] + 1.55 : 26 / 3;
      const cueOut = p.direction ? editPoints(p)[2] : 52 / 3;
      let cue = false;
      const start = performance.now();
      function tick(now: number) {
        if (done) return;
        const t = Math.max(0, (now - start) / 1000);
        set(Math.floor(t) + " / 30s");
        try {
          draw(t);
        } catch {
          stop.current();
          report(
            "Could not render this frame. Check your artwork and try again.",
          );
          return;
        }
        if (demo && !p.eye && t >= cueIn && t < cueOut) {
          if (!cue) {
            cue = true;
            void footage.play().catch(() => {
              if (!done) {
                stop.current();
                report("Demo playback failed. Check your clip and try again.");
              }
            });
          }
          if (!p.direction) {
            const dc = c.getContext("2d")!,
              w = c.width,
              h = c.height;
            const zoom = Math.min(
              (w * 0.46) / footage.videoWidth,
              (h * 0.72) / footage.videoHeight,
            );
            const b = footage.videoWidth * zoom,
              d = footage.videoHeight * zoom,
              x = w * 0.73 - b / 2,
              y = h * 0.54 - d / 2;
            dc.save();
            dc.fillStyle = p.ground;
            dc.fillRect(w * 0.455, h * 0.135, w * 0.545, h * 0.865);
            dc.beginPath();
            dc.roundRect(x, y, b, d, 16);
            dc.clip();
            if (footage.readyState >= 2) dc.drawImage(footage, x, y, b, d);
            dc.restore();
          }
        } else if (cue && !footage.paused) footage.pause();
        if (t < 30) id = requestAnimationFrame(tick);
        else {
          eye.pause();
          footage.pause();
          rec?.stop();
          stream?.getTracks().forEach((t) => t.stop());
          if (ctx?.state !== "closed") void ctx?.close();
          ctx = undefined;
          set("");
        }
      }
      id = requestAnimationFrame(tick);
    } catch {
      if (done) return;
      stop.current();
      report("Playback unavailable. Check media access and try again.");
    }
  }
  return (
    <div className="cut">
      {!p.eye && (
        <Demo
          source={demo}
          disabled={!!status}
          busy={busy}
          change={(value) => {
            choose(value);
            url("");
            report("");
          }}
        />
      )}
      {error && <p role="alert">{error}</p>}
      <canvas ref={ref} hidden={!status || status.includes("unavailable")} />
      {src && !status && <video controls src={src} />}
      <div className="bar">
        <button
          className="hot"
          disabled={recording}
          onClick={() => (status ? stop.current() : play())}
        >
          {status ? "Stop" : "Play launch film"}
        </button>
        {status}
        {src && !status && (
          <a
            href={src}
            download={
              p.brand +
              "-film." +
              (document.createElement("video").canPlayType("video/webm")
                ? "webm"
                : "mp4")
            }
          >
            Save film
          </a>
        )}
      </div>
    </div>
  );
}
