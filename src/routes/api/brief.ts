import { createFileRoute } from "@tanstack/react-router";
import { inspect } from "../../campaign/source.server";
export const Route = createFileRoute("/api/brief")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (
          !request.headers.get("content-type")?.startsWith("application/json")
        )
          return new Response(null, { status: 415 });
        const input = await request.json().catch(() => null);
        if (
          typeof input?.site !== "string" ||
          typeof input?.repo !== "string" ||
          input.site.length > 500 ||
          input.repo.length > 200
        )
          return new Response(null, { status: 400 });
        return Response.json(
          await inspect(input.site.trim(), input.repo.trim()),
          { headers: { "Cache-Control": "no-store" } },
        );
      },
    },
  },
});
