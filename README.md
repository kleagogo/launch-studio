# Launch Studio

Open-source tool that turns a feature merge (or any ship) into a full, on-brand launch kit.

Works for solopreneurs shipping on Product Hunt / X and for product teams at companies. Free tier is full quality.

## What it does

Input: a PR, release, or changelog + light brand context.  
Output: release notes, launch video, social posts (X, LinkedIn, Instagram), Product Hunt kit, in-app announcement, and optional ad creatives — all on-brand.

## Input schema

```ts
type LaunchInput = {
  source: {
    type: "github_pr" | "github_release" | "text" | "changelog";
    url?: string;
    text?: string;
    note?: string; // optional human guidance
  };
  brand?: {
    name: string;
    colors?: string[];
    tone?: string; // or examples of past posts
    logoUrl?: string;
    examples?: string[];
  };
  visuals?: {
    screenshots?: string[];
    stagingUrl?: string;
  };
  channels?: ("x" | "linkedin" | "instagram" | "product_hunt" | "in_app" | "changelog")[];
};
```

## Output schema

```ts
type LaunchKit = {
  releaseNotes: string;
  video?: {
    script: string;
    durationSeconds: number;
    style: string;
  };
  posts: {
    x?: string | string[];
    linkedin?: string;
    instagram?: string;
  };
  productHunt?: {
    tagline: string;
    description: string;
    galleryCaptions?: string[];
  };
  inAppAnnouncement?: string;
  adCreatives?: string[];
};
```

## Usage as API

See `src/index.ts` for the core `generateLaunchKit` function.  
Drop in your own LLM / video provider.

## Usage as MCP

A simple MCP server is included so Cursor, Claude, or any agent can call it.

## Status

Clean skeleton. Free tier = full on-brand quality. Charging model for companies TBD.

MIT License.
