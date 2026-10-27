export const STAGES = [
  {
    value: "idea",
    label: "Idea",
    short: "Idea",
    description: "A concept, sketch, or question. No working build required.",
  },
  {
    value: "prototype",
    label: "Prototype",
    short: "Proto",
    description: "An early build that proves the core interaction.",
  },
  {
    value: "wip",
    label: "Work in Progress",
    short: "WIP",
    description: "Actively being built. Rough edges are part of the point.",
  },
  {
    value: "beta",
    label: "Beta",
    short: "Beta",
    description: "Feature-complete enough for real use and real feedback.",
  },
  {
    value: "shipped",
    label: "Shipped",
    short: "Shipped",
    description: "Released and ready for people to use.",
  },
  {
    value: "archived",
    label: "Archived",
    short: "Archived",
    description: "No longer maintained, but preserved for the record.",
  },
] as const;

export type Stage = (typeof STAGES)[number]["value"];
export const STAGE_VALUES = STAGES.map((s) => s.value) as [Stage, ...Stage[]];
export const stageMeta = (stage: Stage) =>
  STAGES.find((s) => s.value === stage) ?? STAGES[0];

export const CATEGORIES = [
  {
    value: "frontend",
    label: "Frontend",
    slug: "frontend",
    description: "Interfaces, interactions, and the browser as a medium.",
  },
  {
    value: "backend",
    label: "Backend",
    slug: "backend",
    description: "Services, data, infrastructure, and the machinery underneath.",
  },
  {
    value: "fullstack",
    label: "Full Stack",
    slug: "full-stack",
    description: "Products that span the whole stack.",
  },
  {
    value: "ai-ml",
    label: "AI / ML",
    slug: "ai-ml",
    description: "Models, agents, research tools, and machine intelligence.",
  },
  {
    value: "mobile",
    label: "Mobile",
    slug: "mobile",
    description: "Native and cross-platform work made for small screens.",
  },
  {
    value: "devtools",
    label: "Developer Tools",
    slug: "developer-tools",
    description: "Utilities, extensions, and tools that improve the craft.",
  },
  {
    value: "ui-ux",
    label: "UI / UX",
    slug: "ui-ux",
    description: "Design systems, prototypes, and interaction studies.",
  },
  {
    value: "open-source",
    label: "Open Source",
    slug: "open-source",
    description: "Public work built to be used, forked, and extended.",
  },
  {
    value: "creative-coding",
    label: "Creative Coding",
    slug: "creative-coding",
    description: "Code as a creative act: visuals, sound, and play.",
  },
  {
    value: "experiments",
    label: "Experiments",
    slug: "experiments",
    description: "Small tests, technical demos, and gloriously unfinished ideas.",
  },
] as const;

export type Category = (typeof CATEGORIES)[number]["value"];
export const CATEGORY_VALUES = CATEGORIES.map((c) => c.value) as [
  Category,
  ...Category[],
];
export const categoryMeta = (category: Category) =>
  CATEGORIES.find((c) => c.value === category) ?? CATEGORIES[0];

export const TECH_SUGGESTIONS = [
  "TypeScript",
  "React",
  "Next.js",
  "Node.js",
  "Python",
  "Rust",
  "Go",
  "Swift",
  "Kotlin",
  "Svelte",
  "Vue",
  "Astro",
  "Tailwind CSS",
  "Three.js",
  "WebGL",
  "Canvas",
  "WebAssembly",
  "MongoDB",
  "PostgreSQL",
  "Redis",
  "GraphQL",
  "tRPC",
  "OpenAI",
  "Anthropic",
  "PyTorch",
  "TensorFlow",
  "Hugging Face",
  "Figma",
  "Framer Motion",
  "D3.js",
  "Mapbox",
  "Stripe",
  "Supabase",
  "Firebase",
  "Docker",
  "Electron",
  "React Native",
  "Flutter",
  "Vite",
  "Bun",
];

export const PREVIEW_TYPES = [
  {
    value: "visual",
    label: "Visual preview",
    description: "Show a cover, screenshots, or a motion preview.",
  },
  {
    value: "hosted",
    label: "Hosted demo",
    description: "Link a deployed app and embed it when the host allows it.",
  },
  {
    value: "runnable",
    label: "Runnable project",
    description: "An isolated code environment. Not enabled on this deployment.",
  },
] as const;

export type PreviewType = (typeof PREVIEW_TYPES)[number]["value"];

export const REPORT_REASONS = [
  { value: "spam", label: "Spam or manipulation" },
  { value: "harassment", label: "Harassment or hate" },
  { value: "malware", label: "Malware or unsafe preview" },
  { value: "copyright", label: "Copyright or impersonation" },
  { value: "misleading", label: "Misleading or deceptive" },
  { value: "other", label: "Something else" },
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number]["value"];
export const REPORT_REASON_VALUES = REPORT_REASONS.map((r) => r.value) as [
  ReportReason,
  ...ReportReason[],
];

export const VISIBILITIES = ["public", "unlisted"] as const;
export type Visibility = (typeof VISIBILITIES)[number];

export const PROJECT_STATUSES = [
  "draft",
  "published",
  "archived",
  "deleted",
] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const FEED_MODES = [
  {
    value: "for-you",
    label: "For You",
    description: "A mix of your interests, follows, and what is moving now.",
  },
  {
    value: "fresh",
    label: "Fresh",
    description: "The newest work on HATCH.",
  },
  {
    value: "trending",
    label: "Trending",
    description: "Projects drawing genuine recent attention.",
  },
  {
    value: "feedback",
    label: "Need Feedback",
    description: "Builders explicitly asking for a considered look.",
  },
  {
    value: "shipped",
    label: "Just Shipped",
    description: "Work that has made it out into the world.",
  },
  {
    value: "following",
    label: "Following",
    description: "New work from people you follow.",
  },
] as const;

export type FeedMode = (typeof FEED_MODES)[number]["value"];

export const PAGE_SIZE = 12;

export const LIMITS = {
  title: 90,
  tagline: 160,
  description: 20000,
  comment: 4000,
  bio: 600,
  assetsPerProject: 12,
  screenshotsPerProject: 10,
  maxImageBytes: 10 * 1024 * 1024,
  maxGifBytes: 12 * 1024 * 1024,
  maxVideoBytes: 25 * 1024 * 1024,
  uploadsPerHour: 40,
} as const;

export const SAMPLE_LABEL = "Sample";
