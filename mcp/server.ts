/**
 * Minimal MCP server skeleton.
 * Expose generateLaunchKit as a tool so Cursor / Claude / agents can call it.
 *
 * Install @modelcontextprotocol/sdk and implement the tool handler
 * that calls generateLaunchKit from ../src.
 */

export const tools = [
  {
    name: "generate_launch_kit",
    description:
      "Turn a feature merge, PR, or changelog into a full on-brand launch kit (notes, video script, social posts, Product Hunt assets, in-app announcement).",
    inputSchema: {
      type: "object",
      properties: {
        sourceType: { type: "string", enum: ["github_pr", "github_release", "text", "changelog"] },
        sourceUrl: { type: "string" },
        sourceText: { type: "string" },
        note: { type: "string" },
        brandName: { type: "string" },
        tone: { type: "string" },
        channels: {
          type: "array",
          items: { type: "string" },
        },
      },
      required: ["sourceType"],
    },
  },
];
