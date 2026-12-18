import { randomUUID } from "node:crypto";
import {
  available,
  authorized,
  direct,
  localRemaining,
} from "./creative.server";

function loopback(request: Request) {
  const host = request.headers.get("host");
  return (
    process.env.STUDIO_LOCAL_TRIAL === "1" &&
    !process.env.VERCEL &&
    (host === "127.0.0.1:4188" || host === "localhost:4188") &&
    request.headers.get("sec-fetch-site") === "same-origin"
  );
}
// An explicit local run can continue beyond the original trial without resetting it.
const runs = new Map<string, { remaining: number; until: number }>();
export async function status({ request }: { request: Request }) {
  return Response.json(
    {
      available: available(),
      local: loopback(request),
      remaining: loopback(request) ? await localRemaining() : null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
export async function handle(request: Request) {
  if (!available())
    return Response.json({ error: "AI disabled." }, { status: 503 });
  const local =
    loopback(request) &&
    request.headers.get("origin") === "http://" + request.headers.get("host") &&
    request.headers.get("x-studio-action") === "directions";
  if (!local && !authorized(request.headers.get("authorization")))
    return Response.json(
      { error: "Check your studio access token." },
      { status: 401 },
    );
  if (request.headers.get("sec-fetch-site") === "cross-site")
    return new Response(null, { status: 403 });
  if (
    !request.body ||
    request.headers.get("content-type")?.split(";")[0] !== "application/json"
  )
    return new Response(null, { status: 415 });
  const reader = request.body.getReader(),
    chunks: Uint8Array[] = [];
  let size = 0,
    input;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if ((size += value.length) > 3000000) {
        await reader.cancel();
        return Response.json({ error: "Preview too large." }, { status: 413 });
      }
      chunks.push(value);
    }
    input = JSON.parse(Buffer.concat(chunks).toString());
  } catch {
    return new Response(null, { status: 400 });
  }
  if (local && input?.task === "startPaidRun") {
    const left = await localRemaining();
    if (left === null || left >= 13)
      return Response.json(
        { error: "Trial balance changed. Refresh first." },
        { status: 409 },
      );
    for (const [key, value] of runs)
      if (value.until < Date.now()) runs.delete(key);
    const id = randomUUID();
    runs.set(id, { remaining: 13, until: Date.now() + 3600000 });
    return Response.json({ id }, { headers: { "Cache-Control": "no-store" } });
  }
  const id = local && request.headers.get("X-Studio-Run");
  const extra = id
    ? () => {
        const run = runs.get(id);
        if (!run || run.until < Date.now() || run.remaining <= 0) return false;
        run.remaining--;
        return true;
      }
    : undefined;
  return direct(
    input,
    async (q, args) => {
      // Only a hosted database-backed quota uses SQL. Local runs use the file ledger.
      const { getSql } = await import("../lib/db");
      return (await getSql()).query(q, args);
    },
    request.signal,
    extra,
  );
}
