/**
 * Sample content for the development seed. Every project and sample builder is
 * labelled isSample: true. The demo and moderator accounts are documented
 * fixtures, not production identities. Nothing here is created in production.
 */

export const SAMPLE_USERS = [
  {
    key: "demo",
    username: "demo",
    displayName: "Demo Builder",
    email: "demo@hatch.dev",
    password: "hatch-demo-2026",
    role: "user",
    isSample: false,
    bio: "Testing the room. Building small tools with too many tabs open. This account is a documented development fixture.",
    location: "London, UK",
    website: null,
    skills: ["TypeScript", "React", "MongoDB"],
    interests: ["Local-first", "Developer tools", "Typography"],
    profileVisibility: "public",
    joinedDaysAgo: 210,
  },
  {
    key: "admin",
    username: "hatch_admin",
    displayName: "HATCH Moderator",
    email: "admin@hatch.dev",
    password: "hatch-admin-2026",
    role: "admin",
    isSample: false,
    bio: "Keeping the room habitable. Reads reports, writes notes, archives spam. This account is a documented development fixture.",
    location: "The back room",
    website: null,
    skills: ["Moderation", "Community", "Node.js"],
    interests: ["Community health", "Trust and safety"],
    profileVisibility: "public",
    joinedDaysAgo: 240,
  },
  {
    key: "mira",
    username: "mira",
    displayName: "Mira Chen",
    email: "mira@samples.hatch.dev",
    password: null,
    role: "user",
    isSample: true,
    bio: "Interface engineer. Careful about focus states, type scales, and the last ten percent. Building tools for people who read closely.",
    location: "Vancouver, Canada",
    website: null,
    skills: ["TypeScript", "React", "CSS", "Accessibility"],
    interests: ["Interface craft", "Local-first", "Typography"],
    profileVisibility: "public",
    joinedDaysAgo: 180,
  },
  {
    key: "tomas",
    username: "tomas",
    displayName: "Tomas Ibarra",
    email: "tomas@samples.hatch.dev",
    password: null,
    role: "user",
    isSample: true,
    bio: "Backend engineer. Interested in durable systems, honest failure modes, and databases that fit on a laptop.",
    location: "Barcelona, Spain",
    website: null,
    skills: ["Go", "PostgreSQL", "MongoDB", "Docker"],
    interests: ["Public infrastructure", "Developer tools", "Databases"],
    profileVisibility: "public",
    joinedDaysAgo: 172,
  },
  {
    key: "amara",
    username: "amara",
    displayName: "Amara Okafor",
    email: "amara@samples.hatch.dev",
    password: null,
    role: "user",
    isSample: true,
    bio: "ML engineer turned research toolmaker. Wants citations you can check and models that admit uncertainty.",
    location: "Lagos, Nigeria",
    website: null,
    skills: ["Python", "PyTorch", "Anthropic", "PostgreSQL"],
    interests: ["AI with receipts", "Research tools", "Evaluation"],
    profileVisibility: "public",
    joinedDaysAgo: 165,
  },
  {
    key: "june",
    username: "june",
    displayName: "June Park",
    email: "june@samples.hatch.dev",
    password: null,
    role: "user",
    isSample: true,
    bio: "Creative coder. Draws with data, sound, and weather. Currently learning to make slow interfaces.",
    location: "Seoul, South Korea",
    website: null,
    skills: ["JavaScript", "Canvas", "WebGL", "D3.js"],
    interests: ["Generative systems", "Sound", "Slow interfaces"],
    profileVisibility: "public",
    joinedDaysAgo: 158,
  },
  {
    key: "sol",
    username: "sol",
    displayName: "Sol Rivera",
    email: "sol@samples.hatch.dev",
    password: null,
    role: "user",
    isSample: true,
    bio: "Mobile developer. Makes small, humane tools for interrupted attention. Plants, mostly.",
    location: "Mexico City, Mexico",
    website: null,
    skills: ["React Native", "TypeScript", "SQLite", "Expo"],
    interests: ["Small screens", "Plant care", "Calm technology"],
    profileVisibility: "public",
    joinedDaysAgo: 150,
  },
  {
    key: "devon",
    username: "devon",
    displayName: "Devon Ash",
    email: "devon@samples.hatch.dev",
    password: null,
    role: "user",
    isSample: true,
    bio: "Accessibility engineer. Tests keyboards, contrast, and the edges of browser APIs. Runs a small a11y clinic.",
    location: "Bristol, UK",
    website: null,
    skills: ["TypeScript", "Accessibility", "Playwright", "React"],
    interests: ["Interface craft", "Accessibility", "Browser APIs"],
    profileVisibility: "public",
    joinedDaysAgo: 142,
  },
  {
    key: "noor",
    username: "noor",
    displayName: "Noor Khalid",
    email: "noor@samples.hatch.dev",
    password: null,
    role: "user",
    isSample: true,
    bio: "Product designer. Prototypes in the browser and reads the comments. Interested in community software.",
    location: "Amman, Jordan",
    website: null,
    skills: ["Figma", "React", "TypeScript", "Research"],
    interests: ["Community software", "Interface craft", "Public infrastructure"],
    profileVisibility: "public",
    joinedDaysAgo: 130,
  },
  {
    key: "eli",
    username: "eli",
    displayName: "Eli Morgan",
    email: "eli@samples.hatch.dev",
    password: null,
    role: "user",
    isSample: true,
    bio: "Open-source maintainer. Markdown, static sites, and the unglamorous work of keeping things working.",
    location: "Portland, USA",
    website: null,
    skills: ["TypeScript", "Markdown", "Eleventy", "Node.js"],
    interests: ["Open source", "Static sites", "Documentation"],
    profileVisibility: "public",
    joinedDaysAgo: 118,
  },
  {
    key: "ravi",
    username: "ravi",
    displayName: "Ravi Bansal",
    email: "ravi@samples.hatch.dev",
    password: null,
    role: "user",
    isSample: true,
    bio: "Full-stack developer. Ships small experiments and writes about the process.",
    location: "Bengaluru, India",
    website: null,
    skills: ["JavaScript", "Node.js", "PostgreSQL"],
    interests: ["Experiments", "Developer tools"],
    profileVisibility: "public",
    joinedDaysAgo: 96,
  },
  {
    key: "ines",
    username: "ines",
    displayName: "Ines Moreau",
    email: "ines@samples.hatch.dev",
    password: null,
    role: "user",
    isSample: true,
    bio: "Accessibility researcher. Reads specs for fun. Private profile by choice.",
    location: "Lyon, France",
    website: null,
    skills: ["Accessibility", "Research", "HTML"],
    interests: ["Accessibility", "Public infrastructure"],
    profileVisibility: "private",
    joinedDaysAgo: 84,
  },
];

export const SAMPLE_TOPICS = [
  {
    slug: "local-first",
    name: "Local-first",
    description: "Software that keeps working when the network does not.",
    technologies: ["IndexedDB", "Service Workers", "SQLite", "CRDT"],
    order: 1,
  },
  {
    slug: "interface-craft",
    name: "Interface craft",
    description: "The small decisions that make software feel considered.",
    category: "ui-ux",
    technologies: [],
    order: 2,
  },
  {
    slug: "ai-with-receipts",
    name: "AI with receipts",
    description: "Models, agents, and tools that show their sources.",
    technologies: ["Anthropic", "OpenAI", "Hugging Face", "PyTorch"],
    order: 3,
  },
  {
    slug: "developer-experience",
    name: "Developer experience",
    description: "Tools that shorten the distance between an idea and a running system.",
    category: "devtools",
    technologies: [],
    order: 4,
  },
  {
    slug: "generative-systems",
    name: "Generative systems",
    description: "Code that draws, moves, and listens back.",
    category: "creative-coding",
    technologies: [],
    order: 5,
  },
  {
    slug: "small-screens",
    name: "Small screens",
    description: "Mobile work made with care for thumbs, glare, and interrupted attention.",
    category: "mobile",
    technologies: [],
    order: 6,
  },
  {
    slug: "public-infrastructure",
    name: "Public infrastructure",
    description: "Services, protocols, and plumbing that other people build on.",
    category: "backend",
    technologies: [],
    order: 7,
  },
  {
    slug: "open-source",
    name: "Open source",
    description: "Work made to be read, forked, and maintained in public.",
    category: "open-source",
    technologies: [],
    order: 8,
  },
  {
    slug: "experiments",
    name: "Experiments",
    description: "Small tests, strange demos, and questions with no roadmap.",
    category: "experiments",
    technologies: [],
    order: 9,
  },
];

export const SAMPLE_PROJECTS = [
  {
    key: "field-notes",
    owner: "demo",
    slug: "field-notes",
    title: "Field Notes",
    tagline: "A local-first notebook for the things you notice while building.",
    description: `Field Notes is a notebook that stays with the work.

Most note apps assume you are at a desk, online, and ready to organize. Field Notes assumes the opposite: you are on a train, in a client meeting, or in the ten minutes before a deploy, and you need to catch a thought before it disappears.

## What it does

- Capture a note in one keystroke, even offline.
- Attach a note to a project, a file, or nothing at all.
- Search across everything locally, with an index that survives a refresh.
- Export a project's notes as a single Markdown file.

## How it works

The app is a React client over an IndexedDB store. A service worker keeps the shell available offline. Sync is intentionally optional: the first version is a single-device notebook, not a collaborative database.

## What is still rough

The import flow only understands Markdown. The mobile keyboard toolbar is a first pass. I am still deciding whether "projects" should be folders or saved searches.`,
    category: "frontend",
    technologies: ["TypeScript", "React", "IndexedDB", "Service Workers", "Vite"],
    stage: "beta",
    previewType: "visual",
    feedbackRequested: true,
    feedbackPrompt:
      "I am trying to make the first five minutes feel effortless. Where does the capture flow slow you down, and what would you remove?",
    visibility: "public",
    status: "published",
    demoUrl: null,
    repositoryUrl: null,
    docsUrl: null,
    resources: [
      {
        label: "IndexedDB API",
        url: "https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API",
      },
    ],
    viewCount: 1280,
    versions: [
      {
        label: "v0.1",
        daysAgo: 21,
        stage: "prototype",
        tagline: "A scratchpad for the things you notice while building.",
        description:
          "A first pass at a local-first notebook. Capture a note, keep it in IndexedDB, and see it in one list. No sync, no accounts, no organization yet.",
        changeSummary:
          "First public prototype: capture, local storage, and a single project list.",
      },
      {
        label: "v0.2",
        daysAgo: 9,
        stage: "wip",
        tagline: "A local-first notebook for the things you notice while building.",
        changeSummary:
          "Added offline capture, Markdown export, and a capture-first empty state after the first round of feedback.",
      },
      {
        label: "v0.3",
        daysAgo: 2,
        stage: "beta",
        changeSummary:
          "Reworked the note-to-project flow and added a keyboard-first command bar.",
      },
    ],
    comments: [
      {
        key: "field-notes-1",
        author: "mira",
        daysAgo: 14,
        body: "The offline queue is the strongest part of this. I would make that the promise on the landing screen: 'capture now, organize later.' Right now the empty state still asks me to create a project before I can write, which feels backwards.",
        helpful: true,
        resolved: "v0.2",
        upvoters: ["tomas", "amara"],
      },
      {
        key: "field-notes-2",
        author: "tomas",
        daysAgo: 13,
        parent: "field-notes-1",
        body: "Seconding the capture-first framing. I would also add a global shortcut that works even when the window is not focused, if the browser allows it.",
      },
      {
        key: "field-notes-3",
        author: "demo",
        daysAgo: 13,
        parent: "field-notes-1",
        body: "That is the right critique. I am going to make the capture box the first thing on the screen and move project selection after the note exists.",
      },
      {
        key: "field-notes-4",
        author: "amara",
        daysAgo: 7,
        body: "I lost the thread between a note and the project it belongs to. The project page shows notes, but the note editor does not show the project. A small breadcrumb or a persistent chip would help.",
        helpful: true,
        resolved: "v0.3",
        upvoters: ["demo", "june"],
      },
      {
        key: "field-notes-5",
        author: "june",
        daysAgo: 4,
        body: "The typography is doing a lot of quiet work here. The mono labels and the serif note titles feel like a field journal rather than a productivity app. Please keep the paper texture in dark mode too.",
        helpful: true,
        upvoters: ["mira", "noor"],
      },
    ],
    upvoters: [
      "mira",
      "tomas",
      "amara",
      "june",
      "sol",
      "devon",
      "noor",
      "eli",
      "ravi",
      "ines",
    ],
    downvoters: [],
    bookmarkedBy: ["mira", "tomas", "amara", "june", "sol"],
  },
  {
    key: "relay",
    owner: "demo",
    slug: "relay",
    title: "Relay",
    tagline: "A durable webhook relay with replay, retries, and an honest failure log.",
    description: `Relay sits between a webhook producer and a consumer that is allowed to fail.

It accepts an event, persists it before acknowledging, and retries delivery with an explicit backoff schedule. Every attempt is recorded: request ID, response status, response body, and the next scheduled attempt. A failed delivery can be replayed without losing the original history.

## Why another webhook service?

Most failures I have debugged were not mysterious. They were ordinary: a consumer was down, a response was lost, or a retry duplicated an event. Relay is an attempt to make those states visible instead of hiding them behind a green checkmark.

## The contract

- The producer receives an acknowledgement only after the event is persisted.
- Every delivery carries an idempotency key and the original event ID.
- Retries use exponential backoff with jitter.
- A dead-letter event keeps its full attempt history.

## What is next

A small CLI for replaying a single event locally, and a better story for consumers that cannot deduplicate.`,
    category: "backend",
    technologies: ["TypeScript", "Node.js", "MongoDB", "Redis", "Docker"],
    stage: "wip",
    previewType: "hosted",
    feedbackRequested: true,
    feedbackPrompt:
      "The retry policy is the part I keep second-guessing. Does the backoff schedule and the failure log give you enough confidence to debug a missed webhook?",
    visibility: "public",
    status: "published",
    demoUrl: "/samples/relay-demo.html",
    repositoryUrl: null,
    docsUrl: null,
    resources: [],
    viewCount: 940,
    versions: [
      {
        label: "v0.1",
        daysAgo: 16,
        stage: "prototype",
        tagline: "A small service that accepts webhooks and retries them.",
        description:
          "A first pass at a durable webhook relay. Events are persisted before acknowledgement, retried with a fixed schedule, and listed in a delivery log.",
        changeSummary:
          "First prototype: accept, persist, retry, and expose a delivery log.",
      },
      {
        label: "v0.2",
        daysAgo: 3,
        stage: "wip",
        changeSummary:
          "Added idempotency keys, a replay action, and a clearer failure state after the first review.",
      },
    ],
    comments: [
      {
        key: "relay-1",
        author: "tomas",
        daysAgo: 10,
        body: "The replay path needs idempotency keys on the consumer side, not just the relay side. If a delivery succeeds but the response is lost, a replay will duplicate the event. I would document the contract explicitly and include the original delivery ID in a header.",
        helpful: true,
        resolved: "v0.2",
        upvoters: ["mira", "devon"],
      },
      {
        key: "relay-2",
        author: "mira",
        daysAgo: 6,
        body: "The failure screen is refreshingly honest. I would add the last response body and a copy button for the request ID; those are the two things I always end up digging for in production.",
        helpful: true,
        upvoters: ["tomas"],
      },
      {
        key: "relay-3",
        author: "devon",
        daysAgo: 5,
        parent: "relay-2",
        body: "A 'copy as curl' action would save a step too, especially for local repros.",
      },
      {
        key: "relay-4",
        author: "demo",
        daysAgo: 4,
        parent: "relay-1",
        body: "I am going to add the delivery ID to the consumer contract and document the dedupe requirement. The replay path will keep the original ID.",
      },
    ],
    upvoters: ["mira", "tomas", "amara", "june", "sol", "devon", "noor", "eli"],
    downvoters: ["ravi"],
    bookmarkedBy: ["mira", "tomas", "devon", "noor", "ines"],
  },
  {
    key: "orbit",
    owner: "demo",
    slug: "orbit",
    title: "Orbit",
    tagline: "A calendar for deep work, not a grid of obligations.",
    description: `Orbit is a calendar for people who plan around attention, not around meetings.

The week view starts with protected focus blocks. You drag a block onto a day, and the calendar shows what will move, what will not fit, and how much slack remains. The goal is not to fill every hour. It is to make the cost of a commitment visible before you accept it.

## The prototype

This is a clickable Figma-to-React prototype. The data is local and fake. The interactions are real enough to test the core question: does the calendar help you protect a deep-work morning, or does it become another grid to maintain?

## Open questions

- Should a focus block be a task, a context, or a promise?
- How much should the calendar rearrange other people's time?
- What does an empty week look like when you are recovering?`,
    category: "ui-ux",
    technologies: ["React", "TypeScript", "Framer Motion", "Figma"],
    stage: "prototype",
    previewType: "visual",
    feedbackRequested: true,
    feedbackPrompt:
      "The core interaction is dragging a block of focus time onto a day. Does the prototype communicate what will happen before you drop it, or does it still feel like a calendar?",
    visibility: "public",
    status: "published",
    demoUrl: null,
    repositoryUrl: null,
    docsUrl: null,
    resources: [],
    viewCount: 760,
    versions: [
      {
        label: "v0.1",
        daysAgo: 12,
        stage: "idea",
        tagline: "A calmer way to plan a week of focused work.",
        description:
          "An early clickable sketch of a week view that treats focus time as the default and meetings as the exception.",
        changeSummary:
          "First clickable prototype: week view, focus blocks, and a protected morning.",
      },
      {
        label: "v0.2",
        daysAgo: 5,
        stage: "prototype",
        changeSummary:
          "Reworked the drag preview and added a 'what fits' state after the first critique.",
      },
    ],
    comments: [
      {
        key: "orbit-1",
        author: "mira",
        daysAgo: 8,
        body: "The drag preview is the whole product. Right now the ghost block is the same weight as a real block, so I cannot tell whether I am moving or copying. Make the preview lighter and show the resulting gap.",
        helpful: true,
        resolved: "v0.2",
        upvoters: ["sol"],
      },
      {
        key: "orbit-2",
        author: "sol",
        daysAgo: 4,
        body: "I want to import an existing calendar before I trust a new one. Even a read-only ICS import would let me try this with my real week instead of a demo week.",
      },
    ],
    upvoters: ["mira", "tomas", "amara", "june", "sol", "devon", "noor"],
    downvoters: [],
    bookmarkedBy: ["mira", "sol", "june"],
  },
  {
    key: "sift",
    owner: "amara",
    slug: "sift",
    title: "Sift",
    tagline: "Turn a pile of research notes into a cited brief you can defend.",
    description: `Sift turns a folder of research notes into a brief you can defend.

Paste sources, ask a question, and get a structured summary with claim-level citations. The point is not to replace reading. The point is to make it obvious which sentence came from which source, and where the model is smoothing over a disagreement.

## What is in the prototype

- A source list with titles, URLs, and a primary/secondary label.
- A generated brief with inline citation markers.
- A source panel that shows the exact passage behind each claim.
- A conflict view for sources that disagree.

## What I am trying to avoid

Confidence scores that look more precise than the evidence. A single blog post should not produce a "high confidence" label. I would rather show "one source" or "two sources agree" and let the reader decide.

## Current limitation

The extraction is tuned for HTML articles. PDFs are next, but the citation anchors will need a different model.`,
    category: "ai-ml",
    technologies: ["Python", "FastAPI", "Anthropic", "PostgreSQL", "React"],
    stage: "prototype",
    previewType: "visual",
    feedbackRequested: true,
    feedbackPrompt:
      "I am trying to make the citations useful rather than decorative. When you read the generated brief, can you tell which claim came from which source, and where you would go to check it?",
    visibility: "public",
    status: "published",
    demoUrl: null,
    repositoryUrl: null,
    docsUrl: null,
    resources: [],
    viewCount: 1510,
    versions: [
      {
        label: "v0.1",
        daysAgo: 18,
        stage: "prototype",
        tagline: "A research assistant that shows its sources.",
        description:
          "A first pass at a research brief with inline citations. The model summarizes, but every claim is linked to a source passage.",
        changeSummary:
          "First prototype: paste sources, ask a question, get a brief with inline citations.",
      },
      {
        label: "v0.2",
        daysAgo: 6,
        stage: "prototype",
        changeSummary:
          "Added claim-level citations and a source confidence panel after the first review.",
      },
    ],
    comments: [
      {
        key: "sift-1",
        author: "demo",
        daysAgo: 11,
        body: "The citation density is right, but the confidence labels are doing too much work. 'High confidence' on a single secondary source is misleading. I would rather see 'one source' and 'two sources agree' than a score.",
        helpful: true,
        resolved: "v0.2",
        upvoters: ["june", "tomas"],
      },
      {
        key: "sift-2",
        author: "june",
        daysAgo: 5,
        body: "The generated brief reads like a good research memo. I would love a way to pin a source and say 'this one is primary' so the model stops treating a blog summary and the paper as equal.",
        helpful: true,
        upvoters: ["demo"],
      },
      {
        key: "sift-3",
        author: "tomas",
        daysAgo: 3,
        body: "How do you handle conflicting sources? A diff view of 'source A says X, source B says Y' would be more useful than a smoothed summary.",
      },
    ],
    upvoters: [
      "demo",
      "mira",
      "tomas",
      "june",
      "sol",
      "devon",
      "noor",
      "eli",
      "ravi",
    ],
    downvoters: [],
    bookmarkedBy: ["demo", "mira", "june", "tomas"],
  },
  {
    key: "kiln",
    owner: "tomas",
    slug: "kiln",
    title: "Kiln",
    tagline: "Snapshot, restore, and share a local database in one command.",
    description: `Kiln is a small CLI for making local databases reproducible.

Snapshot a Postgres or SQLite database, restore it on another machine, and share the result with a checksum. The manifest is plain JSON, the archive is streaming, and the restore command can show a dry-run diff before it touches anything.

## Why

Every team I have worked with has a different ritual for getting a realistic local database. Most of them involve a wiki page, a dump file, and a hope. Kiln is an attempt to make that ritual explicit and repeatable.

## What shipped in 1.0

- Streaming snapshot and restore for Postgres and SQLite.
- Content checksums and a manifest format.
- A restore dry-run that lists tables, rows, and conflicts.
- Docker-friendly output for CI.

## What is intentionally out of scope

Kiln does not manage migrations, production credentials, or remote replicas. It is a local development tool, not a backup system.`,
    category: "devtools",
    technologies: ["Go", "PostgreSQL", "SQLite", "Docker"],
    stage: "shipped",
    previewType: "visual",
    feedbackRequested: false,
    feedbackPrompt: null,
    visibility: "public",
    status: "published",
    demoUrl: null,
    repositoryUrl: null,
    docsUrl: null,
    resources: [],
    viewCount: 2040,
    versions: [
      {
        label: "v0.1",
        daysAgo: 60,
        stage: "beta",
        tagline: "A CLI for reproducible local databases.",
        description:
          "A first public beta of the Kiln CLI. Snapshot a local database, restore it elsewhere, and keep a JSON manifest with checksums.",
        changeSummary:
          "First public beta: snapshot, restore, and a manifest format.",
      },
      {
        label: "v1.0",
        daysAgo: 20,
        stage: "shipped",
        changeSummary:
          "Shipped 1.0 with streaming compression, checksums, and a restore dry-run.",
      },
    ],
    comments: [
      {
        key: "kiln-1",
        author: "demo",
        daysAgo: 14,
        body: "The restore output is excellent: it tells me what changed before it touches the database. The one thing missing is a machine-readable summary for CI.",
        helpful: true,
      },
      {
        key: "kiln-2",
        author: "mira",
        daysAgo: 9,
        body: "I would use this tomorrow if it supported a remote source with a read-only replica. Is that on the roadmap, or intentionally out of scope?",
      },
    ],
    upvoters: [
      "demo",
      "mira",
      "amara",
      "june",
      "sol",
      "devon",
      "noor",
      "eli",
      "ravi",
      "ines",
    ],
    downvoters: [],
    bookmarkedBy: ["demo", "mira", "devon", "ines"],
  },
  {
    key: "drift",
    owner: "june",
    slug: "drift",
    title: "Drift",
    tagline: "A tide map that draws itself from live water data.",
    description: `Drift is a tide map that draws itself from public water data.

It pulls a day of tide readings for a handful of estuaries and renders the change as a slow, generative line. The map is meant to be read the way you read weather: not as a dashboard, but as a sense of what the water is doing.

## The sketch

- Three estuaries, one day, one canvas.
- A time scrubber that redraws the line as you move through the day.
- A reduced-motion path that replaces animation with a static sequence.
- A small legend for the current-time marker and the high/low tide.

## What I am unsure about

The motion is the point, but it can also get in the way of reading the data. On a phone in daylight, the lightest line disappears. The next iteration raises the contrast and makes the legend persistent.

## Data

The prototype uses public tide observations. The sample views are generated art, not a live feed.`,
    category: "creative-coding",
    technologies: ["JavaScript", "Canvas", "D3.js", "WebGL"],
    stage: "wip",
    previewType: "visual",
    feedbackRequested: true,
    feedbackPrompt:
      "The map is meant to be read slowly. Does the motion help you see the tide, or does it get in the way of reading the data? I am especially unsure about the mobile view.",
    visibility: "public",
    status: "published",
    demoUrl: null,
    repositoryUrl: null,
    docsUrl: null,
    resources: [
      {
        label: "NOAA tide data",
        url: "https://tidesandcurrents.noaa.gov/",
      },
    ],
    viewCount: 1130,
    versions: [
      {
        label: "v0.1",
        daysAgo: 25,
        stage: "prototype",
        tagline: "A generative tide map made from public water data.",
        description:
          "A first sketch of a generative tide map. One estuary, one day, one canvas, with the tide drawn as a slow line.",
        changeSummary: "First sketch: one estuary, one day, one canvas.",
      },
      {
        label: "v0.2",
        daysAgo: 12,
        stage: "wip",
        tagline: "A tide map that draws itself from live water data.",
        changeSummary:
          "Added three estuaries, a time scrubber, and a reduced-motion path.",
      },
      {
        label: "v0.3",
        daysAgo: 1,
        stage: "wip",
        changeSummary:
          "Reworked the palette and the mobile layout after feedback on legibility.",
      },
    ],
    comments: [
      {
        key: "drift-1",
        author: "demo",
        daysAgo: 7,
        body: "The palette is beautiful, but the lightest line disappears on a phone in daylight. I would raise the contrast on the current-time marker and make the legend persistent rather than hover-only.",
        helpful: true,
        resolved: "v0.3",
        upvoters: ["amara", "mira"],
      },
      {
        key: "drift-2",
        author: "amara",
        daysAgo: 3,
        body: "On a mid-range Android the animation drops frames when the time scrubber moves. The reduced-motion path is good; I would also cap the particle count based on device memory.",
        upvoters: ["demo"],
      },
      {
        key: "drift-3",
        author: "june",
        daysAgo: 2,
        parent: "drift-2",
        body: "That is useful. I am testing a lower particle budget and a static fallback for the first paint. Will post the next iteration once it holds up on my old Pixel.",
      },
    ],
    upvoters: ["demo", "mira", "tomas", "amara", "sol", "devon", "noor", "eli"],
    downvoters: [],
    bookmarkedBy: ["demo", "amara", "mira", "noor"],
  },
  {
    key: "pocket-garden",
    owner: "sol",
    slug: "pocket-garden",
    title: "Pocket Garden",
    tagline: "A plant care companion that asks for less attention, not more.",
    description: `Pocket Garden is a plant care companion that asks for less attention, not more.

Most plant apps turn care into a notification stream. Pocket Garden starts from a different premise: the plants are fine, and your attention is the scarce resource. It groups care into a weekly rhythm, lets you skip a week without guilt, and shows what actually changed.

## What is in the beta

- A plant list with light, water, and soil notes.
- A weekly care digest instead of daily reminders.
- A "skip a week" state for travel, illness, or low bandwidth.
- A local-first log that works without an account.

## The question I keep asking

Does the app feel like it is helping you care for plants, or like another inbox to clear? The notification cadence is the part I most want reviewed.`,
    category: "mobile",
    technologies: ["React Native", "TypeScript", "SQLite", "Expo"],
    stage: "beta",
    previewType: "visual",
    feedbackRequested: true,
    feedbackPrompt:
      "The notification cadence is the thing I most want reviewed. Does the app feel like it is helping you care for plants, or like another inbox to clear?",
    visibility: "public",
    status: "published",
    demoUrl: null,
    repositoryUrl: null,
    docsUrl: null,
    resources: [],
    viewCount: 870,
    versions: [
      {
        label: "v0.1",
        daysAgo: 30,
        stage: "prototype",
        tagline: "A gentler plant care app.",
        description:
          "A first prototype of a plant care app that groups care into a weekly digest instead of daily reminders.",
        changeSummary:
          "First prototype: plant list, watering log, and a weekly digest.",
      },
      {
        label: "v0.2",
        daysAgo: 8,
        stage: "beta",
        changeSummary:
          "Replaced daily reminders with a weekly rhythm and added a 'skip a week' state.",
      },
    ],
    comments: [
      {
        key: "pocket-garden-1",
        author: "mira",
        daysAgo: 16,
        body: "The daily reminders made me feel guilty, which is the opposite of the promise. The weekly rhythm is better. I would go further and let me choose 'I am traveling' for a date range.",
        helpful: true,
        resolved: "v0.2",
        upvoters: ["noor", "june"],
      },
      {
        key: "pocket-garden-2",
        author: "noor",
        daysAgo: 4,
        body: "The plant illustrations are lovely and the empty state is kind. I would add a way to log a plant that is already struggling without making it feel like a failure state.",
        helpful: true,
      },
    ],
    upvoters: [
      "demo",
      "mira",
      "tomas",
      "amara",
      "june",
      "devon",
      "noor",
      "eli",
      "ines",
    ],
    downvoters: [],
    bookmarkedBy: ["demo", "mira", "noor", "june"],
  },
  {
    key: "fold",
    owner: "mira",
    slug: "fold",
    title: "Fold",
    tagline: "Markdown decks that feel like a well-set book, not a slide template.",
    description: `Fold is a Markdown presentation tool for talks that feel like a well-set book.

Write a deck in Markdown, present it in the browser, and keep the source in your repository. Fold handles speaker notes, keyboard navigation, a print stylesheet, and a small theme API without turning the deck into a design project.

## What shipped in 1.0

- Markdown to slides with a clean, readable default theme.
- Speaker view with notes and a quiet timer.
- Accessible focus states and reduced-motion support.
- A print stylesheet for handouts.
- A theme API for teams that need their own type and color.

## Why another deck tool

Because the deck should live next to the work. Fold is intentionally small: no cloud account, no analytics, no collaborative editing. The source is the artifact.`,
    category: "open-source",
    technologies: ["TypeScript", "React", "Vite", "Markdown"],
    stage: "shipped",
    previewType: "visual",
    feedbackRequested: false,
    feedbackPrompt: null,
    visibility: "public",
    status: "published",
    demoUrl: null,
    repositoryUrl: null,
    docsUrl: null,
    resources: [],
    viewCount: 3120,
    versions: [
      {
        label: "v0.1",
        daysAgo: 90,
        stage: "beta",
        tagline: "A small Markdown presentation tool.",
        description:
          "A first public beta of Fold: write a deck in Markdown, present it in the browser, and print a handout.",
        changeSummary:
          "First public beta: Markdown to slides, keyboard navigation, and a print stylesheet.",
      },
      {
        label: "v1.0",
        daysAgo: 40,
        stage: "shipped",
        changeSummary:
          "Shipped 1.0 with speaker notes, a theme API, and accessible focus states.",
      },
    ],
    comments: [
      {
        key: "fold-1",
        author: "demo",
        daysAgo: 30,
        body: "The speaker view is the feature I did not know I wanted. The notes are legible and the timer is quiet. I would love a way to export a PDF with the notes included.",
        helpful: true,
      },
      {
        key: "fold-2",
        author: "eli",
        daysAgo: 20,
        body: "The print stylesheet is good, but code blocks break across pages in Safari. A break-inside: avoid on pre elements fixed it locally for me.",
      },
    ],
    upvoters: [
      "demo",
      "tomas",
      "amara",
      "june",
      "sol",
      "devon",
      "noor",
      "eli",
      "ravi",
      "ines",
    ],
    downvoters: [],
    bookmarkedBy: ["demo", "tomas", "devon", "ines"],
  },
  {
    key: "threshold",
    owner: "devon",
    slug: "threshold",
    title: "Threshold",
    tagline: "A tiny instrument for testing focus states, contrast, and keyboard traps.",
    description: `Threshold is a tiny instrument for testing focus states, contrast, and keyboard traps.

It is still an idea with a working sketch. The current page lets you paste a component, tab through its focus path, and see a contrast reading for text on a solid background. It is meant to be a teaching tool and a quick sanity check, not a compliance audit.

## The sketch

- A focus-path visualizer that shows where Tab goes.
- A contrast meter for text and interactive elements.
- A keyboard-trap detector for modals and menus.
- A plain-language verdict: pass, check manually, or fail.

## What I am deciding

Would a browser extension or a paste-in HTML panel be more useful for testing a real component? I am trying to find the smallest useful version. The sample art is illustrative; the tool does not claim to be a certified accessibility checker.`,
    category: "experiments",
    technologies: ["TypeScript", "React", "Web Audio API"],
    stage: "idea",
    previewType: "visual",
    feedbackRequested: true,
    feedbackPrompt:
      "This is still a sketch. Would a browser extension or a paste-in HTML panel be more useful for testing a real component? I am trying to decide what the smallest useful version is.",
    visibility: "public",
    status: "published",
    demoUrl: null,
    repositoryUrl: null,
    docsUrl: null,
    resources: [
      {
        label: "WCAG quick reference",
        url: "https://www.w3.org/WAI/WCAG22/quickref/",
      },
    ],
    viewCount: 430,
    versions: [
      {
        label: "v0.1",
        daysAgo: 6,
        stage: "idea",
        changeSummary:
          "First public sketch: a focus-state playground with a contrast meter.",
      },
    ],
    comments: [
      {
        key: "threshold-1",
        author: "ines",
        daysAgo: 3,
        body: "The contrast meter is useful, but it only checks text against a solid background. Most of the failures I see are text over gradients or images. Even a warning that says 'manual check required' would help.",
        upvoters: ["demo"],
      },
      {
        key: "threshold-2",
        author: "demo",
        daysAgo: 2,
        body: "This is a useful teaching tool. I would keep the scope tiny: one component, one focus path, one clear verdict. The extension can come later.",
        helpful: true,
      },
      {
        key: "threshold-spam",
        author: "ravi",
        daysAgo: 1.2,
        body: "Want more eyes on your launch? I can put your project in front of 40k developers this week. DM me.",
        status: "hidden",
      },
    ],
    upvoters: ["demo", "mira", "amara", "june", "sol", "noor"],
    downvoters: [],
    bookmarkedBy: ["demo", "ines"],
  },
  {
    key: "lattice",
    owner: "mira",
    slug: "lattice",
    title: "Lattice",
    tagline: "A permissions matrix for teams that have outgrown a spreadsheet.",
    description: `Lattice is a permissions matrix for teams that have outgrown a spreadsheet.

It shows roles, resources, and the effective permission at each intersection. Role inheritance is visible, changes are previewed before they are applied, and every edit leaves an audit trail.

## What is in the beta

- A matrix view for roles and resources.
- Role inheritance with an effective-permission preview.
- A change diff that shows the before and after state.
- An audit trail for permission changes.
- A filter for finding a person or a resource quickly.

## The hard part

At eight roles and twenty resources, the matrix is readable. At forty resources, it becomes a wall. I am testing a person view that answers "what can this person do?" and a resource view for "who can touch this?" The matrix can stay as the overview.

## Data

The sample views use fictional roles and resources. No customer data is included.`,
    category: "fullstack",
    technologies: ["Next.js", "TypeScript", "MongoDB", "Zod", "Tailwind CSS"],
    stage: "beta",
    previewType: "visual",
    feedbackRequested: true,
    feedbackPrompt:
      "The matrix is readable at 8 roles and 20 resources, but I have not tested it at 40. Does the filtering model make sense, or would you expect to search by person instead?",
    visibility: "public",
    status: "published",
    demoUrl: null,
    repositoryUrl: null,
    docsUrl: null,
    resources: [],
    viewCount: 980,
    versions: [
      {
        label: "v0.1",
        daysAgo: 22,
        stage: "prototype",
        tagline: "A clearer way to see who can do what.",
        description:
          "A first prototype of a permissions matrix with roles, resources, and an editable cell view.",
        changeSummary:
          "First prototype: roles, resources, and an editable matrix.",
      },
      {
        label: "v0.2",
        daysAgo: 4,
        stage: "beta",
        changeSummary:
          "Added role inheritance, a change preview, and an audit trail after the first review.",
      },
    ],
    comments: [
      {
        key: "lattice-1",
        author: "demo",
        daysAgo: 9,
        body: "The change preview is the right idea. I would make the diff more explicit: show the effective permission before and after, not just the cell that changed. Inheritance is where I would expect to get surprised.",
        helpful: true,
        resolved: "v0.2",
        upvoters: ["tomas", "amara"],
      },
      {
        key: "lattice-2",
        author: "amara",
        daysAgo: 3,
        body: "At 40 resources the matrix becomes a wall. I would add a person view that answers 'what can this person do?' and a resource view for 'who can touch this?' The matrix can stay as the overview.",
        upvoters: ["demo"],
      },
      {
        key: "lattice-3",
        author: "tomas",
        daysAgo: 2,
        parent: "lattice-2",
        body: "A person view would also make onboarding reviews much easier. The matrix is for auditing; the person view is for answering questions.",
      },
    ],
    upvoters: ["demo", "tomas", "amara", "june", "sol", "devon", "noor", "eli"],
    downvoters: [],
    bookmarkedBy: ["demo", "tomas", "amara"],
  },
  {
    key: "quiet-room",
    owner: "demo",
    slug: "the-quiet-room",
    title: "The Quiet Room",
    tagline: "A private space for the work before it is ready to be seen.",
    description: `The Quiet Room is a private space for the work before it is ready to be seen.

The idea is simple: a project page that only you can open, with no votes, no comments, and no public URL. A place to keep the half-formed question, the ugly first pass, and the notes that are not yet a post.

This is a draft. The current sketch is a single private page with a title, a body, and a list of links. I am still deciding whether it should be part of HATCH or a separate tool.`,
    category: "experiments",
    technologies: ["Next.js", "TypeScript"],
    stage: "idea",
    previewType: "visual",
    feedbackRequested: false,
    feedbackPrompt: null,
    visibility: "public",
    status: "draft",
    demoUrl: null,
    repositoryUrl: null,
    docsUrl: null,
    resources: [],
    viewCount: 0,
    createdDaysAgo: 3,
    updatedDaysAgo: 1,
    versions: [],
    comments: [],
    upvoters: [],
    downvoters: [],
    bookmarkedBy: [],
  },
  {
    key: "paper-radio",
    owner: "june",
    slug: "paper-radio",
    title: "Paper Radio",
    tagline: "A weekly audio letter from a walk, a room, or a city.",
    description: `Paper Radio was a weekly audio letter from a walk, a room, or a city.

Each issue was a short field recording, a transcript, and a drawing. The project ran for eleven issues and then went quiet. I am keeping the archive online because the form still interests me, but I am not maintaining the build.

## What is here

- Eleven issues, each with audio, transcript, and a drawing.
- A static Eleventy site with no tracking.
- An RSS feed that still works.

## Why archived

The editing rhythm was harder to sustain than the code. I may return to it with a smaller format. For now, the archive is the project.`,
    category: "creative-coding",
    technologies: ["JavaScript", "Web Audio API", "Eleventy"],
    stage: "archived",
    previewType: "visual",
    feedbackRequested: false,
    feedbackPrompt: null,
    visibility: "unlisted",
    status: "archived",
    demoUrl: null,
    repositoryUrl: null,
    docsUrl: null,
    resources: [],
    viewCount: 1640,
    createdDaysAgo: 170,
    updatedDaysAgo: 120,
    versions: [
      {
        label: "v1.0",
        daysAgo: 150,
        stage: "archived",
        changeSummary: "Final issue and archive release.",
      },
    ],
    comments: [],
    upvoters: ["mira", "tomas", "amara", "sol"],
    downvoters: [],
    bookmarkedBy: ["eli", "noor"],
  },
];

export const SAMPLE_FOLLOWS = [
  ["demo", "mira"],
  ["demo", "tomas"],
  ["demo", "amara"],
  ["demo", "june"],
  ["mira", "demo"],
  ["mira", "tomas"],
  ["mira", "june"],
  ["tomas", "demo"],
  ["tomas", "mira"],
  ["tomas", "amara"],
  ["amara", "demo"],
  ["amara", "mira"],
  ["amara", "tomas"],
  ["amara", "june"],
  ["june", "demo"],
  ["june", "amara"],
  ["june", "sol"],
  ["sol", "demo"],
  ["sol", "mira"],
  ["sol", "june"],
  ["devon", "demo"],
  ["devon", "mira"],
  ["noor", "demo"],
  ["noor", "mira"],
  ["noor", "amara"],
  ["noor", "june"],
  ["noor", "sol"],
  ["eli", "demo"],
  ["eli", "mira"],
  ["eli", "tomas"],
  ["ravi", "demo"],
  ["ravi", "tomas"],
  ["ines", "mira"],
  ["ines", "amara"],
];

export const SAMPLE_REPORTS = [
  {
    key: "report-spam",
    reporter: "demo",
    targetType: "comment",
    targetKey: "threshold-spam",
    reason: "spam",
    details:
      "Sample report: promotional message with no relation to the project or the discussion.",
    status: "open",
    daysAgo: 1.2,
  },
  {
    key: "report-misleading",
    reporter: "noor",
    targetType: "project",
    targetKey: "lattice",
    reason: "misleading",
    details:
      "Sample report: the permissions matrix looks like a real customer dataset. The project is sample content, but the page should make that unmistakable.",
    status: "open",
    daysAgo: 2.1,
  },
  {
    key: "report-resolved",
    reporter: "eli",
    targetType: "project",
    targetKey: "threshold",
    reason: "other",
    details:
      "Sample report: the contrast meter could be mistaken for a compliance audit. It needs a clearer disclaimer.",
    status: "resolved",
    moderator: "admin",
    moderatorNote:
      "Reviewed. The page describes Threshold as an experiment and does not claim compliance. No action needed.",
    daysAgo: 6,
    resolvedDaysAgo: 2,
  },
  {
    key: "report-dismissed",
    reporter: "ines",
    targetType: "comment",
    targetKey: "fold-2",
    reason: "other",
    details:
      "Sample report: this is a helpful bug report, not a violation. Filing to test the dismiss path.",
    status: "dismissed",
    moderator: "admin",
    moderatorNote:
      "Dismissed. This is exactly the kind of technical note the community wants.",
    daysAgo: 4,
    resolvedDaysAgo: 1,
  },
];
