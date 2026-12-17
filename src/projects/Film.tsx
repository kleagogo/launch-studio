import { useEffect, useRef, useState } from "react";
import { asset, frame, media, type Project } from "./director";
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
        The middle scene plays the first 8.7 seconds without audio. Choose a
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
      const m = await media(p);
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
      if (p.eye) {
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
      frame(c, p, m, 0, 1, 0, eye);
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
      function tone(at: number, hz: number, d: number, level: number) {
        const a = ctx!,
          o = a.createOscillator(),
          v = a.createGain(),
          t = a.currentTime + at;
        o.frequency.setValueAtTime(hz, t);
        o.frequency.exponentialRampToValueAtTime(hz * 0.75, t + d);
        v.gain.setValueAtTime(0, t);
        v.gain.linearRampToValueAtTime(level, t + 0.015);
        v.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(v);
        v.connect(bus);
        v.connect(a.destination);
        o.start(t);
        o.stop(t + d);
      }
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
      let cue = false;
      const start = performance.now();
      function tick(now: number) {
        if (done) return;
        const t = (now - start) / 1000;
        set(Math.floor(t) + " / 30s");
        frame(c, p, m, 0, 1, t, eye);
        if (demo && !p.eye && t >= 26 / 3 && t < 52 / 3) {
          if (!cue) {
            cue = true;
            void footage.play().catch(() => {
              if (!done) {
                stop.current();
                report("Demo playback failed. Check your clip and try again.");
              }
            });
          }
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
