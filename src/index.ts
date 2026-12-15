import type { LaunchInput, LaunchKit } from "./types";

/**
 * Core function. Plug in your own LLM and video provider.
 * Free tier = full on-brand quality.
 */
export async function generateLaunchKit(input: LaunchInput): Promise<LaunchKit> {
  // TODO: implement with your preferred model
  // 1. Fetch / parse source (PR, release, or text)
  // 2. Apply brand context
  // 3. Generate each requested channel
  // 4. Return structured LaunchKit

  return {
    releaseNotes: "TODO: generate on-brand release notes",
    posts: {},
  };
}

export type { LaunchInput, LaunchKit } from "./types";
