export type SourceType = "github_pr" | "github_release" | "text" | "changelog";

export type Channel =
  | "x"
  | "linkedin"
  | "instagram"
  | "product_hunt"
  | "in_app"
  | "changelog";

export interface Brand {
  name: string;
  colors?: string[];
  tone?: string;
  logoUrl?: string;
  examples?: string[];
}

export interface Visuals {
  screenshots?: string[];
  stagingUrl?: string;
}

export interface LaunchInput {
  source: {
    type: SourceType;
    url?: string;
    text?: string;
    note?: string;
  };
  brand?: Brand;
  visuals?: Visuals;
  channels?: Channel[];
}

export interface VideoOutput {
  script: string;
  durationSeconds: number;
  style: string;
}

export interface ProductHuntKit {
  tagline: string;
  description: string;
  galleryCaptions?: string[];
}

export interface LaunchKit {
  releaseNotes: string;
  video?: VideoOutput;
  posts: {
    x?: string | string[];
    linkedin?: string;
    instagram?: string;
  };
  productHunt?: ProductHuntKit;
  inAppAnnouncement?: string;
  adCreatives?: string[];
}
