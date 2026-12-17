import { createFileRoute } from "@tanstack/react-router";
import { direct } from "../../projects/vision.server";
export const Route = createFileRoute("/api/vision")({
  server: {
    handlers: {
      GET: async () =>
        Response.json({
          available: !!(
            process.env.OPENAI_API_KEY &&
            process.env.LAUNCH_STUDIO_VISION === "1"
          ),
        }),
      POST: async ({ request }) => {
        if (
          !request.headers
            .get("content-type")
            ?.startsWith("application/json") ||
          !request.body
        )
          return new Response(null, { status: 415 });
        const reader = request.body.getReader(),
          decoder = new TextDecoder();
        let raw = "",
          size = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if ((size += value.length) > 2200000) {
            await reader.cancel();
            return new Response(null, { status: 413 });
          }
          raw += decoder.decode(value, { stream: true });
        }
        let input;
        try {
          input = JSON.parse(raw + decoder.decode());
        } catch {
          return new Response(null, { status: 400 });
        }
        return direct(input);
      },
    },
  },
});
