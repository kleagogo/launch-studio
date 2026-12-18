import Projects from "../projects/Projects";
import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/")({ component: Studio });
function Studio() {
  return <Projects />;
}
