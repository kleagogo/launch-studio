import { useEffect, useRef, useState } from "react";
import { asset, frame, media, type Project } from "./director";
export default function Film({ p }: { p: Project }) {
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
    set("Preparing footage…");
    const c = ref.current!,
      eye = document.createElement("video");
    let done = false,
      id = 0,
      ctx: AudioContext | undefined,
      rec: MediaRecorder | undefined,
      stream: MediaStream | undefined;
    stop.current = () => {
      done = true;
      cancelAnimationFrame(id);
      eye.pause();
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
      if (p.eye) {
        eye.crossOrigin = "anonymous";
        eye.muted = true;
        eye.playsInline = true;
        eye.src = asset("eye.mp4");
        await eye.play();
      }
      if (done) {
        eye.pause();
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
      const start = performance.now();
      function tick(now: number) {
        if (done) return;
        const t = (now - start) / 1000;
        set(Math.floor(t) + " / 30s");
        frame(c, p, m, 0, 1, t, eye);
        if (t < 30) id = requestAnimationFrame(tick);
        else {
          eye.pause();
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
      set("Playback unavailable. Check media access and try again.");
    }
  }
  return (
    <div className="cut">
      <canvas ref={ref} hidden={!status || status.includes("unavailable")} />
      {src && !status && <video controls src={src} />}
      <div className="bar">
        <button
          className="hot"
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
