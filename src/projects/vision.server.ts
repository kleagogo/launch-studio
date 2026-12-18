import { available, authorized, direct } from "./creative.server";
import { getSql } from "../lib/db";
function loopback(request: Request) {
  const host = request.headers.get("host");
  return (
    process.env.STUDIO_LOCAL_TRIAL === "1" &&
    !process.env.VERCEL &&
    (host === "127.0.0.1:4188" || host === "localhost:4188") &&
    request.headers.get("sec-fetch-site") === "same-origin"
  );
}
export function status({ request }: { request: Request }) {
  return Response.json(
    { available: available(), local: loopback(request) },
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
  return direct(
    input,
    async (q, args) => (await getSql()).query(q, args),
    request.signal,
  );
}
