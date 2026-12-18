import { available, authorized, direct } from "./creative.server";
import { getSql } from "../lib/db";
export function status() {
  return Response.json(
    { available: available() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
export async function handle(request: Request) {
  if (!available())
    return Response.json({ error: "AI disabled." }, { status: 503 });
  if (!authorized(request.headers.get("authorization")))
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
