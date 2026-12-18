import { createFileRoute } from "@tanstack/react-router";
import { handle, status } from "../../projects/vision.server";
export const Route = createFileRoute("/api/vision")({
  server: { handlers: { GET: status, POST: ({ request }) => handle(request) } },
});
