import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Sample artwork is generated as plain SVG so the seed can stay standalone and
 * the repository does not need to ship binary fixtures. The files are served
 * directly from /public/samples and are never presented as user uploads.
 */

export const SAMPLE_ART_PROJECTS = [
  {
    key: "field-notes",
    title: "Field Notes",
    subtitle: "Capture now. Organize later.",
    index: "01",
    motif: "cards",
    palette: {
      bg: "#e7d9c4",
      ink: "#241f1a",
      accent: "#b4552d",
      surface: "#f4ead9",
      panel: "#d8c4a6",
    },
  },
  {
    key: "relay",
    title: "Relay",
    subtitle: "Retries with receipts.",
    index: "02",
    motif: "arcs",
    palette: {
      bg: "#0b1b2b",
      ink: "#e9f2f7",
      accent: "#3d8bfd",
      surface: "#10263b",
      panel: "#17344f",
    },
  },
  {
    key: "orbit",
    title: "Orbit",
    subtitle: "A calendar for deep work.",
    index: "03",
    motif: "orbits",
    palette: {
      bg: "#f0e7dd",
      ink: "#1b1b2b",
      accent: "#d95f4b",
      surface: "#fbf6ef",
      panel: "#d9c7b8",
    },
  },
  {
    key: "sift",
    title: "Sift",
    subtitle: "Research with receipts.",
    index: "04",
    motif: "sheets",
    palette: {
      bg: "#101410",
      ink: "#e8f5d8",
      accent: "#a8ff60",
      surface: "#172017",
      panel: "#21301f",
    },
  },
  {
    key: "kiln",
    title: "Kiln",
    subtitle: "Databases, fired and finished.",
    index: "05",
    motif: "bricks",
    palette: {
      bg: "#ead9c8",
      ink: "#2b1a12",
      accent: "#b34a2f",
      surface: "#f7ede2",
      panel: "#d4b49a",
    },
  },
  {
    key: "drift",
    title: "Drift",
    subtitle: "The tide, drawn slowly.",
    index: "06",
    motif: "waves",
    palette: {
      bg: "#071b24",
      ink: "#dff7f7",
      accent: "#4fd1c5",
      surface: "#0c2a36",
      panel: "#12404d",
    },
  },
  {
    key: "pocket-garden",
    title: "Pocket Garden",
    subtitle: "Less attention, more care.",
    index: "07",
    motif: "garden",
    palette: {
      bg: "#e4e9d7",
      ink: "#1f2b1c",
      accent: "#6f8f4a",
      surface: "#f2f5e9",
      panel: "#c9d3b4",
    },
  },
  {
    key: "fold",
    title: "Fold",
    subtitle: "Markdown, well set.",
    index: "08",
    motif: "folds",
    palette: {
      bg: "#f2eadf",
      ink: "#211b16",
      accent: "#e0472f",
      surface: "#fbf7f0",
      panel: "#d9c8b8",
    },
  },
  {
    key: "threshold",
    title: "Threshold",
    subtitle: "Test the edge of focus.",
    index: "09",
    motif: "doorway",
    palette: {
      bg: "#f2e34a",
      ink: "#121212",
      accent: "#121212",
      surface: "#faf37a",
      panel: "#e2d33e",
    },
  },
  {
    key: "lattice",
    title: "Lattice",
    subtitle: "Who can do what, clearly.",
    index: "10",
    motif: "lattice",
    palette: {
      bg: "#1b1730",
      ink: "#f0e9ff",
      accent: "#b69cff",
      surface: "#262044",
      panel: "#332b58",
    },
  },
  {
    key: "quiet-room",
    title: "The Quiet Room",
    subtitle: "Work before it is ready.",
    index: "11",
    motif: "draft",
    palette: {
      bg: "#d9d7d1",
      ink: "#222222",
      accent: "#777777",
      surface: "#e9e7e1",
      panel: "#c8c5be",
    },
  },
  {
    key: "paper-radio",
    title: "Paper Radio",
    subtitle: "A letter from somewhere.",
    index: "12",
    motif: "radio",
    palette: {
      bg: "#2a1d22",
      ink: "#f5e6e8",
      accent: "#d98a9a",
      surface: "#3a2930",
      panel: "#4a343c",
    },
  },
];

export const SAMPLE_AVATARS = [
  { key: "demo", initials: "DB", bg: "#d8d3c8", ink: "#1b1b1b", accent: "#8a7c68" },
  { key: "admin", initials: "HM", bg: "#1b1b1b", ink: "#f2eee6", accent: "#b7b0a2" },
  { key: "mira", initials: "MC", bg: "#ead6c8", ink: "#2a1b14", accent: "#c26a45" },
  { key: "tomas", initials: "TI", bg: "#c9d8e6", ink: "#101c2a", accent: "#4b7ea8" },
  { key: "amara", initials: "AO", bg: "#d7e4c7", ink: "#1c2a16", accent: "#6f8f4a" },
  { key: "june", initials: "JP", bg: "#c6e2e2", ink: "#102222", accent: "#3d8f8f" },
  { key: "sol", initials: "SR", bg: "#e7dfb8", ink: "#292510", accent: "#a08c38" },
  { key: "devon", initials: "DA", bg: "#efe7b0", ink: "#252210", accent: "#9a8f27" },
  { key: "noor", initials: "NK", bg: "#e8cfd3", ink: "#2c151a", accent: "#b56b78" },
  { key: "eli", initials: "EL", bg: "#d8d0ea", ink: "#1d1730", accent: "#7c6aaa" },
  { key: "ravi", initials: "RB", bg: "#ead2bd", ink: "#2b1a10", accent: "#b36b3a" },
  { key: "ines", initials: "IM", bg: "#d5d8dc", ink: "#1a1d21", accent: "#6d757e" },
];

function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function grid(palette, step = 80) {
  const lines = [];
  for (let x = 0; x <= 1600; x += step) {
    lines.push(
      `<line x1="${x}" y1="0" x2="${x}" y2="1000" stroke="${palette.ink}" stroke-width="1" opacity="0.06"/>`,
    );
  }
  for (let y = 0; y <= 1000; y += step) {
    lines.push(
      `<line x1="0" y1="${y}" x2="1600" y2="${y}" stroke="${palette.ink}" stroke-width="1" opacity="0.06"/>`,
    );
  }
  return lines.join("");
}

function motif(name, p) {
  const common = `stroke="${p.ink}" fill="none"`;
  switch (name) {
    case "cards":
      return `
        <g transform="translate(60 20)">
          <rect x="120" y="120" width="540" height="360" rx="10" fill="${p.panel}" stroke="${p.ink}" stroke-width="2" transform="rotate(-7 390 300)"/>
          <rect x="180" y="150" width="540" height="360" rx="10" fill="${p.surface}" stroke="${p.ink}" stroke-width="2" transform="rotate(3 450 330)"/>
          <rect x="240" y="180" width="540" height="360" rx="10" fill="${p.bg}" stroke="${p.ink}" stroke-width="2" transform="rotate(-2 510 360)"/>
          <line x1="292" y1="250" x2="700" y2="250" stroke="${p.accent}" stroke-width="7"/>
          <line x1="292" y1="292" x2="650" y2="292" stroke="${p.ink}" stroke-width="3" opacity="0.55"/>
          <line x1="292" y1="326" x2="680" y2="326" stroke="${p.ink}" stroke-width="3" opacity="0.35"/>
          <line x1="292" y1="360" x2="590" y2="360" stroke="${p.ink}" stroke-width="3" opacity="0.35"/>
          <circle cx="728" cy="220" r="14" fill="${p.accent}"/>
          <path d="M 292 430 C 390 392 470 470 560 430 S 680 404 720 440" ${common} stroke-width="3" opacity="0.5"/>
        </g>`;
    case "arcs":
      return `
        <g transform="translate(120 60)">
          <circle cx="420" cy="330" r="40" fill="${p.accent}"/>
          <circle cx="420" cy="330" r="130" ${common} stroke-width="3" opacity="0.7"/>
          <circle cx="420" cy="330" r="230" ${common} stroke-width="3" opacity="0.5"/>
          <circle cx="420" cy="330" r="330" ${common} stroke-width="3" opacity="0.3"/>
          <circle cx="420" cy="330" r="430" ${common} stroke-width="3" opacity="0.18"/>
          <path d="M 420 330 L 790 140" ${common} stroke-width="2" opacity="0.7"/>
          <path d="M 420 330 L 180 620" ${common} stroke-width="2" opacity="0.5"/>
          <circle cx="790" cy="140" r="11" fill="${p.ink}"/>
          <circle cx="180" cy="620" r="11" fill="${p.accent}"/>
          <rect x="610" y="430" width="210" height="86" fill="${p.surface}" stroke="${p.ink}" stroke-width="2"/>
          <line x1="632" y1="462" x2="790" y2="462" stroke="${p.accent}" stroke-width="5"/>
          <line x1="632" y1="490" x2="748" y2="490" stroke="${p.ink}" stroke-width="2" opacity="0.5"/>
        </g>`;
    case "orbits":
      return `
        <g transform="translate(80 40)">
          <ellipse cx="470" cy="330" rx="400" ry="150" ${common} stroke-width="2" transform="rotate(-18 470 330)" opacity="0.65"/>
          <ellipse cx="470" cy="330" rx="330" ry="220" ${common} stroke-width="2" transform="rotate(22 470 330)" opacity="0.45"/>
          <ellipse cx="470" cy="330" rx="210" ry="330" ${common} stroke-width="2" transform="rotate(-8 470 330)" opacity="0.3"/>
          <circle cx="470" cy="330" r="54" fill="${p.accent}"/>
          <circle cx="790" cy="220" r="18" fill="${p.ink}"/>
          <circle cx="220" cy="500" r="12" fill="${p.ink}"/>
          <rect x="560" y="500" width="260" height="120" fill="${p.surface}" stroke="${p.ink}" stroke-width="2"/>
          <line x1="584" y1="534" x2="790" y2="534" stroke="${p.ink}" stroke-width="2" opacity="0.45"/>
          <line x1="584" y1="562" x2="748" y2="562" stroke="${p.accent}" stroke-width="6"/>
          <line x1="584" y1="590" x2="700" y2="590" stroke="${p.ink}" stroke-width="2" opacity="0.35"/>
        </g>`;
    case "sheets":
      return `
        <g transform="translate(90 30)">
          <polygon points="160,110 690,70 790,560 250,640" fill="${p.panel}" opacity="0.7"/>
          <polygon points="230,80 760,120 700,610 170,560" fill="${p.surface}" opacity="0.8"/>
          <polygon points="300,130 720,90 760,520 280,610" fill="${p.bg}" stroke="${p.ink}" stroke-width="2"/>
          <line x1="350" y1="220" x2="680" y2="200" stroke="${p.accent}" stroke-width="7"/>
          <line x1="350" y1="266" x2="650" y2="250" stroke="${p.ink}" stroke-width="3" opacity="0.5"/>
          <line x1="350" y1="310" x2="700" y2="292" stroke="${p.ink}" stroke-width="3" opacity="0.35"/>
          <line x1="350" y1="354" x2="600" y2="340" stroke="${p.ink}" stroke-width="3" opacity="0.35"/>
          <circle cx="700" cy="150" r="16" fill="${p.accent}"/>
          <path d="M 360 450 C 430 410 520 480 640 430" ${common} stroke-width="3" opacity="0.55"/>
        </g>`;
    case "bricks":
      return `
        <g transform="translate(110 60)">
          <rect x="120" y="90" width="250" height="110" fill="${p.accent}"/>
          <rect x="390" y="90" width="330" height="110" fill="${p.panel}" stroke="${p.ink}" stroke-width="2"/>
          <rect x="120" y="220" width="390" height="110" fill="${p.surface}" stroke="${p.ink}" stroke-width="2"/>
          <rect x="530" y="220" width="190" height="110" fill="${p.panel}" stroke="${p.ink}" stroke-width="2"/>
          <rect x="120" y="350" width="180" height="110" fill="${p.panel}" stroke="${p.ink}" stroke-width="2"/>
          <rect x="320" y="350" width="400" height="110" fill="${p.accent}" opacity="0.75"/>
          <rect x="120" y="480" width="600" height="40" fill="${p.ink}" opacity="0.75"/>
          <line x1="152" y1="140" x2="330" y2="140" stroke="${p.ink}" stroke-width="4" opacity="0.65"/>
          <line x1="422" y1="270" x2="680" y2="270" stroke="${p.ink}" stroke-width="4" opacity="0.45"/>
          <line x1="350" y1="400" x2="690" y2="400" stroke="${p.ink}" stroke-width="4" opacity="0.6"/>
        </g>`;
    case "waves":
      return `
        <g transform="translate(60 60)">
          <path d="M 0 420 C 140 300 250 520 390 400 S 650 280 800 420 S 960 540 1040 380" ${common} stroke-width="4" opacity="0.85"/>
          <path d="M 0 470 C 140 350 250 570 390 450 S 650 330 800 470 S 960 590 1040 430" ${common} stroke-width="3" opacity="0.55"/>
          <path d="M 0 520 C 140 400 250 620 390 500 S 650 380 800 520 S 960 640 1040 480" ${common} stroke-width="3" opacity="0.35"/>
          <path d="M 0 570 C 140 450 250 670 390 550 S 650 430 800 570 S 960 690 1040 530" ${common} stroke-width="3" opacity="0.2"/>
          <circle cx="390" cy="400" r="14" fill="${p.accent}"/>
          <line x1="390" y1="150" x2="390" y2="720" stroke="${p.accent}" stroke-width="2" stroke-dasharray="6 10" opacity="0.65"/>
          <rect x="680" y="120" width="230" height="100" fill="${p.surface}" stroke="${p.ink}" stroke-width="2"/>
          <line x1="704" y1="156" x2="884" y2="156" stroke="${p.accent}" stroke-width="5"/>
          <line x1="704" y1="184" x2="840" y2="184" stroke="${p.ink}" stroke-width="2" opacity="0.45"/>
        </g>`;
    case "garden":
      return `
        <g transform="translate(100 40)">
          <circle cx="300" cy="300" r="170" fill="${p.panel}" opacity="0.65"/>
          <circle cx="540" cy="260" r="130" fill="${p.accent}" opacity="0.85"/>
          <circle cx="680" cy="400" r="190" fill="${p.surface}" stroke="${p.ink}" stroke-width="2"/>
          <path d="M 300 620 C 300 470 310 380 300 300" ${common} stroke-width="4"/>
          <path d="M 540 620 C 540 430 550 350 540 260" ${common} stroke-width="4"/>
          <path d="M 680 620 C 680 500 690 450 680 400" ${common} stroke-width="4"/>
          <path d="M 300 480 C 220 440 210 370 300 390" ${common} stroke-width="3" opacity="0.7"/>
          <path d="M 540 440 C 630 400 640 330 550 350" ${common} stroke-width="3" opacity="0.7"/>
          <path d="M 680 520 C 590 490 580 420 670 440" ${common} stroke-width="3" opacity="0.7"/>
          <line x1="220" y1="640" x2="780" y2="640" stroke="${p.ink}" stroke-width="3" opacity="0.5"/>
          <rect x="620" y="120" width="220" height="88" fill="${p.bg}" stroke="${p.ink}" stroke-width="2"/>
          <line x1="644" y1="154" x2="814" y2="154" stroke="${p.accent}" stroke-width="5"/>
          <line x1="644" y1="182" x2="780" y2="182" stroke="${p.ink}" stroke-width="2" opacity="0.4"/>
        </g>`;
    case "folds":
      return `
        <g transform="translate(80 30)">
          <polygon points="200,120 760,120 480,470" fill="${p.panel}" stroke="${p.ink}" stroke-width="2"/>
          <polygon points="480,470 760,120 760,620" fill="${p.surface}" stroke="${p.ink}" stroke-width="2"/>
          <polygon points="200,120 480,470 200,620" fill="${p.accent}" opacity="0.85"/>
          <polygon points="200,620 480,470 760,620 480,730" fill="${p.bg}" stroke="${p.ink}" stroke-width="2"/>
          <line x1="260" y1="200" x2="430" y2="200" stroke="${p.ink}" stroke-width="4" opacity="0.65"/>
          <line x1="300" y1="250" x2="440" y2="250" stroke="${p.ink}" stroke-width="3" opacity="0.4"/>
          <line x1="530" y1="220" x2="690" y2="220" stroke="${p.ink}" stroke-width="3" opacity="0.5"/>
          <circle cx="480" cy="470" r="13" fill="${p.ink}"/>
        </g>`;
    case "doorway":
      return `
        <g transform="translate(100 40)">
          <rect x="170" y="80" width="520" height="640" fill="${p.surface}" stroke="${p.ink}" stroke-width="3"/>
          <rect x="250" y="160" width="360" height="480" fill="${p.bg}" stroke="${p.ink}" stroke-width="3"/>
          <rect x="310" y="220" width="240" height="360" fill="${p.accent}" opacity="0.9"/>
          <rect x="350" y="260" width="160" height="280" fill="${p.surface}"/>
          <line x1="430" y1="220" x2="430" y2="580" stroke="${p.ink}" stroke-width="3"/>
          <circle cx="650" cy="400" r="9" fill="${p.ink}"/>
          <path d="M 740 150 L 900 150 L 900 610 L 740 610" ${common} stroke-width="3" opacity="0.55"/>
          <line x1="740" y1="150" x2="740" y2="610" stroke="${p.ink}" stroke-width="2" stroke-dasharray="8 10" opacity="0.5"/>
          <rect x="760" y="470" width="190" height="90" fill="${p.panel}" stroke="${p.ink}" stroke-width="2"/>
          <line x1="784" y1="504" x2="920" y2="504" stroke="${p.ink}" stroke-width="4"/>
          <line x1="784" y1="532" x2="890" y2="532" stroke="${p.ink}" stroke-width="2" opacity="0.45"/>
        </g>`;
    case "lattice":
      return `
        <g transform="translate(80 30)">
          ${Array.from({ length: 5 }, (_, row) =>
            Array.from({ length: 6 }, (_, col) => {
              const x = 160 + col * 120;
              const y = 120 + row * 120;
              const filled = (row + col) % 7 === 0 || (row === 2 && col === 4);
              return `<rect x="${x}" y="${y}" width="104" height="104" fill="${filled ? p.accent : "none"}" stroke="${p.ink}" stroke-width="2" opacity="${filled ? "0.95" : "0.6"}"/>`;
            }).join(""),
          ).join("")}
          <line x1="160" y1="740" x2="880" y2="740" stroke="${p.ink}" stroke-width="2" opacity="0.5"/>
          <rect x="620" y="560" width="260" height="100" fill="${p.surface}" stroke="${p.ink}" stroke-width="2"/>
          <line x1="644" y1="596" x2="850" y2="596" stroke="${p.accent}" stroke-width="5"/>
          <line x1="644" y1="624" x2="810" y2="624" stroke="${p.ink}" stroke-width="2" opacity="0.4"/>
        </g>`;
    case "radio":
      return `
        <g transform="translate(100 40)">
          <circle cx="420" cy="430" r="80" fill="${p.accent}"/>
          <path d="M 330 340 A 130 130 0 0 0 330 520" ${common} stroke-width="4" opacity="0.8"/>
          <path d="M 270 280 A 220 220 0 0 0 270 580" ${common} stroke-width="3" opacity="0.55"/>
          <path d="M 210 220 A 310 310 0 0 0 210 640" ${common} stroke-width="3" opacity="0.32"/>
          <path d="M 510 340 A 130 130 0 0 1 510 520" ${common} stroke-width="4" opacity="0.8"/>
          <path d="M 570 280 A 220 220 0 0 1 570 580" ${common} stroke-width="3" opacity="0.55"/>
          <path d="M 630 220 A 310 310 0 0 1 630 640" ${common} stroke-width="3" opacity="0.32"/>
          <line x1="420" y1="120" x2="420" y2="350" stroke="${p.ink}" stroke-width="4"/>
          <circle cx="420" cy="110" r="10" fill="${p.ink}"/>
          <rect x="700" y="180" width="240" height="120" fill="${p.surface}" stroke="${p.ink}" stroke-width="2"/>
          <line x1="724" y1="218" x2="914" y2="218" stroke="${p.accent}" stroke-width="5"/>
          <line x1="724" y1="248" x2="870" y2="248" stroke="${p.ink}" stroke-width="2" opacity="0.45"/>
          <line x1="724" y1="276" x2="900" y2="276" stroke="${p.ink}" stroke-width="2" opacity="0.3"/>
        </g>`;
    case "draft":
    default:
      return `
        <g transform="translate(100 40)">
          <rect x="170" y="100" width="620" height="560" fill="${p.surface}" stroke="${p.ink}" stroke-width="2" stroke-dasharray="12 12"/>
          <line x1="170" y1="100" x2="790" y2="660" stroke="${p.ink}" stroke-width="2" opacity="0.25"/>
          <line x1="790" y1="100" x2="170" y2="660" stroke="${p.ink}" stroke-width="2" opacity="0.25"/>
          <rect x="300" y="240" width="360" height="220" fill="${p.panel}" stroke="${p.ink}" stroke-width="2"/>
          <line x1="332" y1="292" x2="620" y2="292" stroke="${p.accent}" stroke-width="5"/>
          <line x1="332" y1="330" x2="580" y2="330" stroke="${p.ink}" stroke-width="2" opacity="0.45"/>
          <line x1="332" y1="364" x2="600" y2="364" stroke="${p.ink}" stroke-width="2" opacity="0.3"/>
          <text x="480" y="540" text-anchor="middle" fill="${p.ink}" font-family="ui-monospace, monospace" font-size="16" letter-spacing="4" opacity="0.6">UNPUBLISHED</text>
        </g>`;
  }
}

function coverSvg(project) {
  const p = project.palette;
  const titleSize = project.title.length > 12 ? 76 : 92;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000" role="img" aria-labelledby="cover-title-${project.key}">
  <title id="cover-title-${project.key}">Sample cover for ${escapeXml(project.title)}</title>
  <rect width="1600" height="1000" fill="${p.bg}"/>
  ${grid(p)}
  <line x1="520" y1="90" x2="520" y2="910" stroke="${p.ink}" stroke-width="1" opacity="0.22"/>
  <g transform="translate(560 170)">${motif(project.motif, p)}</g>
  <g transform="translate(96 76)">
    <path d="M 0 0 L 34 0 M 0 0 L 0 34" stroke="${p.ink}" stroke-width="2"/>
    <path d="M 34 34 L 34 0 M 34 34 L 0 34" stroke="${p.ink}" stroke-width="2" opacity="0.35"/>
    <circle cx="17" cy="17" r="3" fill="${p.accent}"/>
  </g>
  <text x="150" y="102" fill="${p.ink}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="17" letter-spacing="5" opacity="0.72">HATCH / SAMPLE ${project.index}</text>
  <text x="1496" y="102" text-anchor="end" fill="${p.ink}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="14" letter-spacing="3" opacity="0.5">NOT USER UPLOADED</text>
  <text x="96" y="${project.title.length > 12 ? 790 : 800}" fill="${p.ink}" font-family="Helvetica, Arial, sans-serif" font-size="${titleSize}" font-weight="600" letter-spacing="-4">${escapeXml(project.title)}</text>
  <text x="100" y="858" fill="${p.ink}" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="30" opacity="0.82">${escapeXml(project.subtitle)}</text>
  <line x1="96" y1="900" x2="470" y2="900" stroke="${p.ink}" stroke-width="1" opacity="0.35"/>
  <text x="96" y="936" fill="${p.ink}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12" letter-spacing="3" opacity="0.5">BUILD. SHARE. EVOLVE.</text>
</svg>
`;
}

function screenshotSvg(project, variant) {
  const p = project.palette;
  const inverted = variant === 2;
  const bg = inverted ? p.surface : p.bg;
  const frame = inverted ? p.bg : p.surface;
  const sidebar = variant === 1;
  const mainX = sidebar ? 430 : 120;
  const mainWidth = sidebar ? 1060 : 1360;
  const motifScale = variant === 1 ? 0.72 : 0.92;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000" role="img" aria-labelledby="shot-title-${project.key}-${variant}">
  <title id="shot-title-${project.key}-${variant}">Sample interface study ${variant} for ${escapeXml(project.title)}</title>
  <rect width="1600" height="1000" fill="${bg}"/>
  <rect x="70" y="70" width="1460" height="860" fill="${frame}" stroke="${p.ink}" stroke-width="2"/>
  <rect x="70" y="70" width="1460" height="58" fill="${p.ink}"/>
  <circle cx="104" cy="99" r="7" fill="${p.bg}" opacity="0.8"/>
  <circle cx="128" cy="99" r="7" fill="${p.bg}" opacity="0.55"/>
  <circle cx="152" cy="99" r="7" fill="${p.bg}" opacity="0.35"/>
  <text x="196" y="105" fill="${p.bg}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="15" letter-spacing="3" opacity="0.9">${escapeXml(project.title.toUpperCase())} / SAMPLE VIEW 0${variant}</text>
  <text x="1496" y="105" text-anchor="end" fill="${p.bg}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12" letter-spacing="3" opacity="0.6">HATCH</text>
  ${
    sidebar
      ? `<rect x="70" y="128" width="300" height="802" fill="${p.panel}" stroke="${p.ink}" stroke-width="2"/>
         <line x1="104" y1="188" x2="320" y2="188" stroke="${p.ink}" stroke-width="4" opacity="0.7"/>
         <line x1="104" y1="226" x2="270" y2="226" stroke="${p.ink}" stroke-width="2" opacity="0.35"/>
         <line x1="104" y1="258" x2="290" y2="258" stroke="${p.ink}" stroke-width="2" opacity="0.35"/>
         <line x1="104" y1="290" x2="240" y2="290" stroke="${p.ink}" stroke-width="2" opacity="0.35"/>
         <rect x="104" y="350" width="228" height="64" fill="${p.accent}" opacity="0.9"/>
         <line x1="126" y1="382" x2="300" y2="382" stroke="${p.bg}" stroke-width="4"/>
         <line x1="104" y1="470" x2="300" y2="470" stroke="${p.ink}" stroke-width="2" opacity="0.3"/>
         <line x1="104" y1="504" x2="260" y2="504" stroke="${p.ink}" stroke-width="2" opacity="0.3"/>
         <line x1="104" y1="538" x2="286" y2="538" stroke="${p.ink}" stroke-width="2" opacity="0.3"/>
         <circle cx="120" cy="850" r="18" fill="${p.accent}"/>
         <line x1="152" y1="844" x2="280" y2="844" stroke="${p.ink}" stroke-width="2" opacity="0.4"/>
         <line x1="152" y1="862" x2="240" y2="862" stroke="${p.ink}" stroke-width="2" opacity="0.25"/>`
      : ""
  }
  <g transform="translate(${mainX} ${variant === 1 ? 190 : 200}) scale(${motifScale})">${motif(project.motif, p)}</g>
  <text x="${mainX}" y="${variant === 1 ? 880 : 900}" fill="${p.ink}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12" letter-spacing="3" opacity="0.55">SAMPLE INTERFACE STUDY / ${escapeXml(project.index)}.${variant} — NOT A CUSTOMER DATASET</text>
  <line x1="${mainX}" y1="${variant === 1 ? 846 : 866}" x2="${mainX + mainWidth}" y2="${variant === 1 ? 846 : 866}" stroke="${p.ink}" stroke-width="1" opacity="0.3"/>
</svg>
`;
}

function avatarSvg(avatar) {
  const size = 240;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-labelledby="avatar-title-${avatar.key}">
  <title id="avatar-title-${avatar.key}">Sample avatar for ${escapeXml(avatar.key)}</title>
  <rect width="${size}" height="${size}" fill="${avatar.bg}"/>
  <circle cx="120" cy="120" r="82" fill="none" stroke="${avatar.ink}" stroke-width="1.5" opacity="0.28"/>
  <circle cx="120" cy="120" r="58" fill="${avatar.accent}" opacity="0.9"/>
  <text x="120" y="132" text-anchor="middle" fill="${avatar.ink}" font-family="Helvetica, Arial, sans-serif" font-size="42" font-weight="600" letter-spacing="-2">${escapeXml(avatar.initials)}</text>
  <path d="M 20 20 L 44 20 M 20 20 L 20 44" stroke="${avatar.ink}" stroke-width="2" opacity="0.7"/>
  <path d="M 220 220 L 196 220 M 220 220 L 220 196" stroke="${avatar.ink}" stroke-width="2" opacity="0.7"/>
</svg>
`;
}

function relayDemoHtml() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>Relay — sample retry simulator</title>
  <style>
    :root {
      color-scheme: dark;
      --bg: #0b1b2b;
      --panel: #10263b;
      --line: #2a4b6b;
      --ink: #e9f2f7;
      --muted: #8ba8bf;
      --signal: #3d8bfd;
      --ok: #9fe870;
      --bad: #ff8a7a;
      --mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      --sans: Inter, ui-sans-serif, system-ui, sans-serif;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      background: var(--bg);
      color: var(--ink);
      font-family: var(--sans);
      background-image: linear-gradient(rgba(233,242,247,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(233,242,247,.035) 1px, transparent 1px);
      background-size: 64px 64px;
    }
    header {
      display: flex; justify-content: space-between; gap: 16px;
      padding: 18px 28px; border-bottom: 1px solid var(--line);
      font-family: var(--mono); font-size: 11px; letter-spacing: .14em; text-transform: uppercase; color: var(--muted);
    }
    header strong { color: var(--ink); font-weight: 500; }
    main { max-width: 1080px; margin: 0 auto; padding: 48px 28px 64px; }
    h1 { margin: 0; font-size: clamp(42px, 7vw, 88px); line-height: .92; letter-spacing: -.06em; font-weight: 600; }
    h1 em { font-family: Georgia, serif; font-weight: 400; letter-spacing: -.04em; }
    .lede { max-width: 640px; color: var(--muted); font-size: 15px; line-height: 1.65; margin: 22px 0 34px; }
    .badge { display: inline-block; margin-bottom: 22px; padding: 6px 9px; border: 1px solid var(--line); color: var(--signal); font-family: var(--mono); font-size: 10px; letter-spacing: .12em; text-transform: uppercase; }
    .grid { display: grid; grid-template-columns: minmax(280px, .8fr) minmax(320px, 1.2fr); gap: 20px; align-items: start; }
    form, .log { background: var(--panel); border: 1px solid var(--line); padding: 20px; }
    .panel-title { margin: 0 0 16px; font-family: var(--mono); font-size: 11px; letter-spacing: .14em; text-transform: uppercase; color: var(--muted); }
    label { display: block; margin: 0 0 14px; font-family: var(--mono); font-size: 10px; letter-spacing: .1em; text-transform: uppercase; color: var(--muted); }
    label span { display: block; margin-bottom: 6px; }
    input, select { width: 100%; height: 42px; border: 1px solid var(--line); background: var(--bg); color: var(--ink); padding: 0 11px; font-family: var(--mono); font-size: 13px; border-radius: 0; }
    input:focus, select:focus { outline: 2px solid var(--signal); outline-offset: 1px; }
    button { width: 100%; height: 44px; border: 1px solid var(--signal); background: var(--signal); color: #06111c; font-family: var(--mono); font-size: 11px; letter-spacing: .12em; text-transform: uppercase; cursor: pointer; }
    button:hover { filter: brightness(1.08); }
    .log ol { list-style: none; margin: 0; padding: 0; min-height: 286px; }
    .log li { display: grid; grid-template-columns: 78px 1fr auto; gap: 12px; padding: 11px 0; border-bottom: 1px solid var(--line); font-family: var(--mono); font-size: 12px; animation: in 180ms ease both; }
    .log li:last-child { border-bottom: 0; }
    .log .attempt { color: var(--muted); }
    .log .status-ok { color: var(--ok); }
    .log .status-bad { color: var(--bad); }
    .log .empty { color: var(--muted); font-family: var(--mono); font-size: 12px; line-height: 1.6; }
    .log .summary { margin-top: 14px; padding-top: 14px; border-top: 1px solid var(--line); font-family: var(--mono); font-size: 12px; color: var(--muted); line-height: 1.6; }
    footer { margin-top: 28px; padding-top: 18px; border-top: 1px solid var(--line); color: var(--muted); font-family: var(--mono); font-size: 10px; letter-spacing: .08em; line-height: 1.8; text-transform: uppercase; }
    @keyframes in { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
    @media (max-width: 760px) { .grid { grid-template-columns: 1fr; } main { padding-top: 34px; } }
  </style>
</head>
<body>
  <header><span><strong>HATCH / SAMPLE</strong> · Relay</span><span>Static demo · no network</span></header>
  <main>
    <span class="badge">Sample demo / retry simulator</span>
    <h1>Retries with <em>receipts.</em></h1>
    <p class="lede">A small, honest simulation of Relay's delivery policy. Nothing is sent over the network. Change the failure rate and watch the backoff schedule produce a delivery log you can reason about.</p>
    <div class="grid">
      <form id="relay-form">
        <h2 class="panel-title">Delivery policy</h2>
        <label><span>Endpoint</span><input value="https://api.example.dev/hooks/build" readonly></label>
        <label><span>Max attempts</span><input id="attempts" type="number" min="1" max="8" value="5"></label>
        <label><span>Failure rate (%)</span><input id="failure" type="number" min="0" max="100" value="55"></label>
        <label><span>Base delay (seconds)</span><input id="base" type="number" min="1" max="60" value="2"></label>
        <button type="submit">Run simulation</button>
      </form>
      <section class="log" aria-live="polite">
        <h2 class="panel-title">Delivery log</h2>
        <ol id="log"><li class="empty">No attempts yet. Run the simulation to see the retry schedule.</li></ol>
        <div class="summary" id="summary">The relay persists the event before the first attempt, so a crash cannot lose it.</div>
      </section>
    </div>
    <footer>Simulation only. No webhooks are sent, no accounts exist, and no data leaves this page. Relay is sample content in HATCH; the real project would run its own service.</footer>
  </main>
  <script>
    (function () {
      var form = document.getElementById("relay-form");
      var log = document.getElementById("log");
      var summary = document.getElementById("summary");
      var timers = [];
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        timers.forEach(clearTimeout);
        timers = [];
        log.innerHTML = "";
        var attempts = Math.max(1, Math.min(8, Number(document.getElementById("attempts").value) || 5));
        var failure = Math.max(0, Math.min(100, Number(document.getElementById("failure").value) || 0));
        var base = Math.max(1, Math.min(60, Number(document.getElementById("base").value) || 2));
        var delivered = false;
        var delay = 0;
        for (var i = 1; i <= attempts; i += 1) {
          var failed = Math.random() * 100 < failure;
          if (i > 1) delay = base * Math.pow(2, i - 2);
          (function (attempt, failed, delay) {
            var timer = setTimeout(function () {
              var li = document.createElement("li");
              li.innerHTML = '<span class="attempt">attempt ' + attempt + '</span><span>' + (failed ? "delivery failed" : "delivered") + '</span><span class="' + (failed ? "status-bad" : "status-ok") + '">' + (failed ? "retry" : "200 OK") + '</span>';
              log.appendChild(li);
              if (!failed) {
                delivered = true;
                summary.textContent = "Delivered on attempt " + attempt + ". The delivery log keeps the attempt history and the final response.";
              } else if (attempt === attempts) {
                summary.textContent = "All " + attempts + " attempts failed. The event stays in the dead-letter queue with the full attempt history.";
              }
            }, delay * 120);
            timers.push(timer);
          })(i, failed, delay);
          if (!failed) break;
        }
        summary.textContent = "Simulating " + attempts + " attempt" + (attempts === 1 ? "" : "s") + " at a " + failure + "% failure rate…";
        setTimeout(function () {
          if (!delivered && log.children.length === attempts) {
            summary.textContent = "All " + attempts + " attempts failed. The event stays in the dead-letter queue with the full attempt history.";
          }
        }, 4000);
      });
    })();
  </script>
</body>
</html>
`;
}

export async function writeSampleArt(options = {}) {
  const root = options.root || path.join(process.cwd(), "public", "samples");
  await mkdir(root, { recursive: true });

  const projects = new Map();
  for (const project of SAMPLE_ART_PROJECTS) {
    const cover = coverSvg(project);
    const coverFile = `${project.key}-cover.svg`;
    await writeFile(path.join(root, coverFile), cover, "utf8");

    const screenshots = [];
    for (const variant of [1, 2]) {
      const shot = screenshotSvg(project, variant);
      const shotFile = `${project.key}-${String(variant).padStart(2, "0")}.svg`;
      await writeFile(path.join(root, shotFile), shot, "utf8");
      screenshots.push({
        url: `/samples/${shotFile}`,
        sizeBytes: Buffer.byteLength(shot),
        width: 1600,
        height: 1000,
      });
    }

    projects.set(project.key, {
      cover: {
        url: `/samples/${coverFile}`,
        sizeBytes: Buffer.byteLength(cover),
        width: 1600,
        height: 1000,
      },
      screenshots,
    });
  }

  const avatars = new Map();
  for (const avatar of SAMPLE_AVATARS) {
    const svg = avatarSvg(avatar);
    const file = `avatar-${avatar.key}.svg`;
    await writeFile(path.join(root, file), svg, "utf8");
    avatars.set(avatar.key, {
      url: `/samples/${file}`,
      sizeBytes: Buffer.byteLength(svg),
    });
  }

  const demo = relayDemoHtml();
  await writeFile(path.join(root, "relay-demo.html"), demo, "utf8");

  return { projects, avatars, root };
}
