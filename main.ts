// "The Daily World" — Saturday 28 November 2026.
// Pure-Node stdlib renderer: draws the whole front page with an in-file
// 6x8 bitmap font and a tiny PNG encoder (node:zlib). No network, no
// randomness, no clock: two runs write byte-identical output.
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";

// ---- 6x8 bitmap font: A-Z, 0-9, space and punctuation. One glyph = 8 rows
// of 6 cells, '#' = ink. Drawn fresh for this entry (all-caps newspaper).
const FONT: Record<string, string[]> = {
  A: ["  ##  ", " #  # ", "#    #", "#    #", "######", "#    #", "#    #", "#    #"],
  B: ["##### ", "#    #", "#    #", "##### ", "#    #", "#    #", "#    #", "##### "],
  C: [" #### ", "#    #", "#     ", "#     ", "#     ", "#     ", "#    #", " #### "],
  D: ["####  ", "#   # ", "#    #", "#    #", "#    #", "#    #", "#   # ", "####  "],
  E: ["######", "#     ", "#     ", "##### ", "#     ", "#     ", "#     ", "######"],
  F: ["######", "#     ", "#     ", "##### ", "#     ", "#     ", "#     ", "#     "],
  G: [" #### ", "#    #", "#     ", "#  ###", "#    #", "#    #", "#    #", " ### #"],
  H: ["#    #", "#    #", "#    #", "######", "#    #", "#    #", "#    #", "#    #"],
  I: ["  ##  ", "  ##  ", "  ##  ", "  ##  ", "  ##  ", "  ##  ", "  ##  ", "  ##  "],
  J: ["  ####", "    # ", "    # ", "    # ", "    # ", "    # ", "#   # ", " ###  "],
  K: ["#    #", "#   # ", "#  #  ", "###   ", "#  #  ", "#   # ", "#    #", "#    #"],
  L: ["#     ", "#     ", "#     ", "#     ", "#     ", "#     ", "#     ", "######"],
  M: ["#    #", "##  ##", "# ## #", "# ## #", "#    #", "#    #", "#    #", "#    #"],
  N: ["#    #", "##   #", "# #  #", "#  # #", "#   ##", "#    #", "#    #", "#    #"],
  O: [" #### ", "#    #", "#    #", "#    #", "#    #", "#    #", "#    #", " #### "],
  P: ["##### ", "#    #", "#    #", "##### ", "#     ", "#     ", "#     ", "#     "],
  Q: [" #### ", "#    #", "#    #", "#    #", "#  # #", "#   # ", " ## # ", "    # "],
  R: ["##### ", "#    #", "#    #", "##### ", "#  #  ", "#   # ", "#    #", "#    #"],
  S: [" #### ", "#    #", "#     ", " ###  ", "    # ", "#    #", "#    #", " #### "],
  T: ["######", "  ##  ", "  ##  ", "  ##  ", "  ##  ", "  ##  ", "  ##  ", "  ##  "],
  U: ["#    #", "#    #", "#    #", "#    #", "#    #", "#    #", "#    #", " #### "],
  V: ["#    #", "#    #", "#    #", "#    #", "#    #", " #  # ", " #  # ", "  ##  "],
  W: ["#    #", "#    #", "#    #", "#    #", "# # ##", "# # ##", "##  ##", "#    #"],
  X: ["#    #", "#    #", " #  # ", "  ##  ", "  ##  ", " #  # ", "#    #", "#    #"],
  Y: ["#    #", "#    #", " #  # ", "  ##  ", "  ##  ", "  ##  ", "  ##  ", "  ##  "],
  Z: ["######", "    # ", "   #  ", "  #   ", " #    ", "#     ", "#     ", "######"],
  "0": [" #### ", "#    #", "#   ##", "#  # #", "# #  #", "##   #", "#    #", " #### "],
  "1": ["  ##  ", " ###  ", "  ##  ", "  ##  ", "  ##  ", "  ##  ", "  ##  ", "######"],
  "2": [" #### ", "#    #", "    # ", "   #  ", "  #   ", " #    ", "#     ", "######"],
  "3": ["##### ", "    # ", "    # ", " #### ", "    # ", "    # ", "#    #", " #### "],
  "4": ["   #  ", "  ##  ", " # #  ", "#  #  ", "######", "   #  ", "   #  ", "   #  "],
  "5": ["######", "#     ", "##### ", "    # ", "    # ", "#    #", "#    #", " #### "],
  "6": [" #### ", "#    #", "#     ", "##### ", "#    #", "#    #", "#    #", " #### "],
  "7": ["######", "    # ", "   #  ", "   #  ", "  #   ", "  #   ", " #    ", " #    "],
  "8": [" #### ", "#    #", "#    #", " #### ", "#    #", "#    #", "#    #", " #### "],
  "9": [" #### ", "#    #", "#    #", " #### #", "    # ", "#    #", "#    #", " #### "],
  " ": ["      ", "      ", "      ", "      ", "      ", "      ", "      ", "      "],
  ".": ["      ", "      ", "      ", "      ", "      ", "      ", "  ##  ", "  ##  "],
  ",": ["      ", "      ", "      ", "      ", "      ", "  ##  ", "  ##  ", " #    "],
  ":": ["      ", "  ##  ", "  ##  ", "      ", "  ##  ", "  ##  ", "      ", "      "],
  ";": ["      ", "  ##  ", "  ##  ", "      ", "  ##  ", "  ##  ", " #    ", " #    "],
  "'": ["  ##  ", "  ##  ", "  #   ", "      ", "      ", "      ", "      ", "      "],
  '"': [" # #  ", " # #  ", " # #  ", "      ", "      ", "      ", "      ", "      "],
  "(": ["    # ", "   #  ", "  #   ", "  #   ", "  #   ", "  #   ", "   #  ", "    # "],
  ")": [" #    ", "  #   ", "   #  ", "   #  ", "   #  ", "   #  ", "  #   ", " #    "],
  "/": ["    # ", "    # ", "   #  ", "   #  ", "  #   ", "  #   ", " #    ", " #    "],
  "-": ["      ", "      ", "      ", "######", "      ", "      ", "      ", "      "],
  "+": ["      ", "  ##  ", "  ##  ", "######", "  ##  ", "  ##  ", "      ", "      "],
  "=": ["      ", "      ", "######", "      ", "######", "      ", "      ", "      "],
  "?": [" #### ", "#    #", "    # ", "   #  ", "  ##  ", "      ", "  ##  ", "  ##  "],
  "!": ["  ##  ", "  ##  ", "  ##  ", "  ##  ", "  ##  ", "  ##  ", "      ", "  ##  "],
};

type RGB = [number, number, number];

class Canvas {
  w: number;
  h: number;
  buf: Uint8Array;
  constructor(w: number, h: number, bg: RGB) {
    this.w = w;
    this.h = h;
    this.buf = new Uint8Array(w * h * 3);
    this.fillRect(0, 0, w, h, bg);
  }
  set(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 3;
    this.buf[i] = c[0]; this.buf[i + 1] = c[1]; this.buf[i + 2] = c[2];
  }
  fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) this.set(i, j, c);
  }
  rect(x: number, y: number, w: number, h: number, c: RGB, t = 2): void {
    this.fillRect(x, y, w, t, c);
    this.fillRect(x, y + h - t, w, t, c);
    this.fillRect(x, y, t, h, c);
    this.fillRect(x + w - t, y, t, h, c);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 2): void {
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx - dy, x = x0, y = y0;
    for (let n = 0; n < 4000; n++) {
      this.fillRect(x - Math.floor(t / 2), y - Math.floor(t / 2), t, t, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x += sx; }
      if (e2 < dx) { err += dx; y += sy; }
    }
  }
  disc(cx: number, cy: number, r: number, c: RGB): void {
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++)
        if (x * x + y * y <= r * r) this.set(cx + x, cy + y, c);
  }
  // Draw one glyph cell at integer scale s.
  glyph(ch: string, x: number, y: number, s: number, c: RGB): void {
    const g = FONT[ch] ?? FONT[" "];
    for (let r = 0; r < 8; r++)
      for (let col = 0; col < 6; col++)
        if (g[r][col] === "#") this.fillRect(x + col * s, y + r * s, s, s, c);
  }
  textWidth(t: string, s: number): number {
    return t.length * 6 * s - s; // no trailing gap after last glyph
  }
  text(t: string, x: number, y: number, s: number, c: RGB): void {
    for (let i = 0; i < t.length; i++) this.glyph(t[i], x + i * 6 * s, y, s, c);
  }
  textCenter(t: string, cx: number, y: number, s: number, c: RGB): void {
    this.text(t, cx - Math.floor(this.textWidth(t, s) / 2), y, s, c);
  }
  // Greedy word wrap for a scale-s font into lines no wider than maxW px.
  wrap(t: string, s: number, maxW: number): string[] {
    const words = t.split(" ");
    const lines: string[] = [];
    let cur = "";
    for (const w of words) {
      const cand = cur ? cur + " " + w : w;
      if (this.textWidth(cand, s) <= maxW || !cur) cur = cand;
      else { lines.push(cur); cur = w; }
    }
    if (cur) lines.push(cur);
    return lines;
  }
}

// ---- Minimal PNG encoder (RGB8, filter 0) ----
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(b: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG(c: Canvas): Buffer {
  const raw = Buffer.alloc((c.w * 3 + 1) * c.h);
  for (let y = 0; y < c.h; y++) {
    raw[y * (c.w * 3 + 1)] = 0;
    raw.set(c.buf.subarray(y * c.w * 3, (y + 1) * c.w * 3), y * (c.w * 3 + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(c.w, 0);
  ihdr.writeUInt32BE(c.h, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---- Page content: 28 verified stories, all first reported 28 Nov 2026 ----
const PAPER: RGB = [248, 244, 233];
const INK: RGB = [25, 25, 25];
const RED: RGB = [179, 38, 30];
const TINT_A: RGB = [239, 231, 211];
const TINT_B: RGB = [227, 233, 236];
const NAVY: RGB = [30, 42, 68];
const NAVY_DARK: RGB = [16, 24, 44];
const GOLD: RGB = [212, 175, 55];
const WHITE: RGB = [250, 250, 246];

const LEAD_BRIEF =
  "Saudi air defences shot down a cruise missile aimed at Riyadh overnight. " +
  "Houthi rebels claimed strikes on the capital's airport and an Aramco refinery. " +
  "The Saudi-led coalition hit back at Houthi missile sites.";

const PANELS: { icon: string; lines: string[] }[] = [
  { icon: "drone", lines: ["DRONE WAR", "1,246 DOWNED", "10 KILLED"] },
  { icon: "ballot", lines: ["VICTORIA VOTES", "LABOR OUT AFTER", "12 YEARS"] },
  { icon: "school", lines: ["SCHOOL BLAST", "10 DEAD, 110 HURT", "IN AFGHANISTAN"] },
  { icon: "jet", lines: ["MYANMAR JETS HIT", "WEDDING AND SCHOOL", "DOZENS KILLED"] },
];

const CHIPS: { label: string; icon: string }[] = [
  { label: "KMT WINS", icon: "vote" },
  { label: "MSF STRIKE", icon: "burst" },
  { label: "BIBI OFFERS", icon: "flag" },
  { label: "ALBANIA RIOT", icon: "burst" },
  { label: "OPENAI SUES", icon: "chip" },
  { label: "GOOGLE HALTS", icon: "bolt" },
  { label: "MACY'S 100TH", icon: "star" },
  { label: "FALKLANDS OIL", icon: "drop" },
  { label: "COSTA RICA BAN", icon: "flag" },
  { label: "DUTERTE TRIAL", icon: "columns" },
  { label: "DWP HACKED", icon: "bolt" },
  { label: "LA QUAKE 5.0", icon: "crack" },
  { label: "HONDURAS CRASH", icon: "car" },
  { label: "IRAN STARLINK", icon: "sat" },
  { label: "PERU CRASH", icon: "heli" },
  { label: "TWO PLANES CLIP", icon: "plane" },
  { label: "TURKEY AXES TV", icon: "tv" },
  { label: "REED DIES, 38", icon: "cross" },
  { label: "MIKE LOVE DIES", icon: "note" },
  { label: "USAF HACKED", icon: "bolt" },
  { label: "STORM CLEANUP", icon: "cloud" },
  { label: "F1 QATAR GP", icon: "flag" },
  { label: "CLEMSON WINS", icon: "ball" },
];

// Small pictogram (~26px box) drawn at (cx, cy) for one chip tile.
function drawChipIcon(c: Canvas, kind: string, cx: number, cy: number): void {
  switch (kind) {
    case "vote": // ballot box + check
      c.fillRect(cx - 9, cy - 12, 18, 10, WHITE);
      c.rect(cx - 9, cy - 12, 18, 10, INK, 2);
      c.fillRect(cx - 12, cy - 1, 24, 13, INK);
      c.line(cx - 9, cy + 5, cx - 4, cy + 10, WHITE, 2);
      c.line(cx - 4, cy + 10, cx + 9, cy + 1, WHITE, 2);
      break;
    case "burst": // explosion star
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        c.line(cx, cy, cx + Math.round(Math.cos(a) * 12), cy + Math.round(Math.sin(a) * 12), RED, 2);
      }
      c.disc(cx, cy, 4, INK);
      break;
    case "flag":
      c.line(cx - 6, cy - 12, cx - 6, cy + 12, INK, 2);
      c.fillRect(cx - 6, cy - 12, 15, 9, RED);
      break;
    case "chip": // microchip
      c.fillRect(cx - 7, cy - 7, 14, 14, INK);
      c.fillRect(cx - 3, cy - 3, 6, 6, WHITE);
      for (const [px, py] of [[-11, -4], [-11, 4], [9, -4], [9, 4], [-4, -11], [4, -11], [-4, 9], [4, 9]] as const)
        c.fillRect(cx + px, cy + py, 3, 3, INK);
      break;
    case "bolt":
      c.line(cx + 3, cy - 12, cx - 6, cy + 1, RED, 3);
      c.line(cx - 6, cy + 1, cx + 1, cy + 1, RED, 3);
      c.line(cx + 1, cy + 1, cx - 3, cy + 12, RED, 3);
      break;
    case "star": // four-point star
      c.line(cx, cy - 12, cx, cy + 12, RED, 3);
      c.line(cx - 12, cy, cx + 12, cy, RED, 3);
      c.line(cx - 8, cy - 8, cx + 8, cy + 8, RED, 2);
      c.line(cx - 8, cy + 8, cx + 8, cy - 8, RED, 2);
      c.disc(cx, cy, 3, INK);
      break;
    case "drop":
      c.disc(cx, cy + 3, 8, NAVY);
      c.line(cx - 7, cy + 1, cx, cy - 11, NAVY, 3);
      c.line(cx + 7, cy + 1, cx, cy - 11, NAVY, 3);
      break;
    case "columns": // courthouse
      c.fillRect(cx - 12, cy - 10, 24, 3, INK);
      c.fillRect(cx - 10, cy - 6, 3, 13, INK);
      c.fillRect(cx - 2, cy - 6, 3, 13, INK);
      c.fillRect(cx + 7, cy - 6, 3, 13, INK);
      c.fillRect(cx - 12, cy + 8, 24, 3, INK);
      break;
    case "crack": // quake fissure
      c.line(cx - 11, cy - 11, cx - 4, cy - 2, INK, 3);
      c.line(cx - 4, cy - 2, cx - 9, cy + 5, INK, 3);
      c.line(cx - 9, cy + 5, cx + 1, cy + 11, INK, 3);
      c.line(cx + 2, cy - 11, cx + 8, cy - 3, INK, 3);
      c.line(cx + 8, cy - 3, cx + 4, cy + 6, INK, 3);
      break;
    case "car":
      c.fillRect(cx - 11, cy - 5, 22, 7, INK);
      c.fillRect(cx - 7, cy - 10, 12, 5, INK);
      c.disc(cx - 6, cy + 5, 3, INK);
      c.disc(cx + 6, cy + 5, 3, INK);
      break;
    case "sat":
      c.disc(cx, cy, 5, INK);
      c.line(cx - 11, cy - 8, cx + 11, cy + 8, INK, 2);
      c.fillRect(cx + 6, cy - 11, 7, 5, RED);
      break;
    case "heli":
      c.fillRect(cx - 8, cy - 3, 14, 7, INK);
      c.line(cx - 11, cy - 8, cx + 11, cy - 8, INK, 2);
      c.line(cx + 6, cy, cx + 12, cy - 4, INK, 2);
      c.disc(cx - 4, cy + 6, 2, INK);
      c.disc(cx + 4, cy + 6, 2, INK);
      break;
    case "plane":
      c.line(cx - 12, cy + 2, cx + 12, cy - 2, INK, 3);
      c.line(cx - 2, cy, cx - 6, cy - 9, INK, 2);
      c.line(cx + 2, cy - 1, cx + 6, cy + 7, INK, 2);
      c.line(cx + 9, cy - 2, cx + 12, cy - 7, INK, 2);
      break;
    case "tv":
      c.fillRect(cx - 11, cy - 7, 22, 14, INK);
      c.fillRect(cx - 8, cy - 4, 16, 8, WHITE);
      c.line(cx - 4, cy - 7, cx - 8, cy - 12, INK, 2);
      c.line(cx + 2, cy - 7, cx + 7, cy - 12, INK, 2);
      break;
    case "cross": // obit marker
      c.fillRect(cx - 2, cy - 11, 4, 22, INK);
      c.fillRect(cx - 9, cy - 5, 18, 4, INK);
      break;
    case "note":
      c.disc(cx - 6, cy + 7, 4, INK);
      c.disc(cx + 6, cy + 4, 4, INK);
      c.line(cx - 2, cy + 7, cx - 2, cy - 10, INK, 2);
      c.line(cx + 10, cy + 4, cx + 10, cy - 10, INK, 2);
      c.line(cx - 2, cy - 10, cx + 10, cy - 10, INK, 2);
      break;
    case "cloud":
      c.disc(cx - 6, cy + 1, 6, NAVY);
      c.disc(cx + 2, cy - 3, 7, NAVY);
      c.disc(cx + 7, cy + 2, 5, NAVY);
      c.fillRect(cx - 11, cy + 1, 22, 7, NAVY);
      break;
    case "ball":
      c.disc(cx, cy, 10, INK);
      c.disc(cx, cy, 7, WHITE);
      c.fillRect(cx - 1, cy - 8, 2, 16, INK);
      break;
    default:
      c.disc(cx, cy, 5, INK);
  }
}

function drawDrone(c: Canvas, cx: number, cy: number): void {
  c.fillRect(cx - 30, cy - 8, 60, 16, INK);
  c.disc(cx, cy, 6, RED);
  for (const [ax, ay] of [[-46, -24], [46, -24], [-46, 24], [46, 24]] as const) {
    c.line(cx, cy, cx + ax, cy + ay, INK, 3);
    c.disc(cx + ax, cy + ay, 11, INK);
    c.fillRect(cx + ax - 14, cy + ay - 2, 28, 4, INK);
  }
  c.line(cx - 18, cy + 8, cx - 24, cy + 26, INK, 3);
  c.line(cx + 18, cy + 8, cx + 24, cy + 26, INK, 3);
}
function drawBallot(c: Canvas, cx: number, cy: number): void {
  c.fillRect(cx - 14, cy - 38, 28, 30, WHITE);
  c.rect(cx - 14, cy - 38, 28, 30, INK, 2);
  c.fillRect(cx - 38, cy - 6, 76, 58, INK);
  c.fillRect(cx - 26, cy - 2, 52, 5, RED);
  c.line(cx - 22, cy + 22, cx - 10, cy + 36, WHITE, 4);
  c.line(cx - 10, cy + 36, cx + 26, cy + 8, WHITE, 4);
}
function drawSchool(c: Canvas, cx: number, cy: number): void {
  c.line(cx - 44, cy + 8, cx, cy - 36, INK, 4);
  c.line(cx, cy - 36, cx + 44, cy + 8, INK, 4);
  c.fillRect(cx - 38, cy + 8, 76, 46, INK);
  c.fillRect(cx - 30, cy + 18, 14, 14, WHITE);
  c.fillRect(cx + 16, cy + 18, 14, 14, WHITE);
  c.fillRect(cx - 8, cy + 28, 16, 26, WHITE);
  c.line(cx, cy - 36, cx, cy - 56, INK, 3);
  c.fillRect(cx, cy - 56, 16, 10, RED);
}
function drawJet(c: Canvas, cx: number, cy: number): void {
  c.line(cx - 52, cy + 4, cx + 52, cy - 8, INK, 8);
  c.line(cx - 6, cy - 2, cx - 26, cy - 30, INK, 6);
  c.line(cx + 6, cy - 2, cx + 26, cy + 18, INK, 6);
  c.line(cx + 40, cy - 6, cx + 52, cy - 22, INK, 5);
  for (let i = 0; i < 4; i++) c.disc(cx - 62 - i * 12, cy + 8 + i * 2, 3, RED);
}

function drawLeadArt(c: Canvas, x: number, y: number, w: number, h: number): void {
  c.fillRect(x, y, w, h, NAVY);
  c.rect(x, y, w, h, INK, 2);
  const stars: [number, number][] = [
    [18, 22], [52, 48], [96, 18], [150, 40], [210, 24], [262, 52], [310, 20],
    [348, 44], [40, 88], [130, 76], [230, 92], [330, 78], [368, 110],
  ];
  for (const [sx, sy] of stars) c.disc(x + sx, y + sy, 2, WHITE);
  c.disc(x + w - 52, y + 46, 17, GOLD);
  c.disc(x + w - 58, y + 40, 14, NAVY);
  // Skyline along the bottom.
  const heights = [58, 92, 70, 118, 84, 64, 104, 76, 132, 60, 88, 72];
  let bx = x;
  for (const bh of heights) {
    const bw = Math.floor(w / heights.length);
    c.fillRect(bx, y + h - bh, bw - 3, bh, NAVY_DARK);
    for (let wy = y + h - bh + 10; wy < y + h - 12; wy += 18)
      for (let wx = bx + 5; wx < bx + bw - 8; wx += 12)
        if ((wx + wy) % 3 === 0) c.fillRect(wx, wy, 4, 6, GOLD);
    bx += bw;
  }
  // Shield over the city.
  const shx = x + 118, shy = y + 96;
  c.line(shx, shy, shx + 92, shy, GOLD, 4);
  c.line(shx + 92, shy, shx + 92, shy + 58, GOLD, 4);
  c.line(shx + 92, shy + 58, shx + 46, shy + 104, GOLD, 4);
  c.line(shx + 46, shy + 104, shx, shy + 58, GOLD, 4);
  c.line(shx, shy + 58, shx, shy, GOLD, 4);
  c.fillRect(shx + 6, shy + 6, 80, 92, [58, 74, 110]);
  c.line(shx + 22, shy + 48, shx + 40, shy + 68, GOLD, 5);
  c.line(shx + 40, shy + 68, shx + 74, shy + 28, GOLD, 5);
  // Incoming missile, intercepted: burst above the shield.
  c.line(x + w - 14, y + 16, x + 252, y + 96, WHITE, 3);
  c.disc(x + 252, y + 96, 13, GOLD);
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    c.line(
      x + 252 + Math.round(Math.cos(a) * 14), y + 96 + Math.round(Math.sin(a) * 14),
      x + 252 + Math.round(Math.cos(a) * 26), y + 96 + Math.round(Math.sin(a) * 26),
      GOLD, 3,
    );
  }
  c.text("RIYADH, OVERNIGHT", x + 16, y + 16, 2, GOLD);
}

function drawPage(): Canvas {
  const c = new Canvas(1024, 1024, PAPER);
  // Masthead + date banner.
  c.textCenter("THE DAILY WORLD", 512, 10, 5, INK);
  c.fillRect(24, 64, 976, 4, RED);
  c.textCenter("SATURDAY, 28 NOVEMBER 2026", 512, 78, 3, INK);
  c.fillRect(24, 112, 976, 2, INK);
  // Lead story.
  c.text("MIDDLE EAST", 24, 128, 2, RED);
  c.text("SAUDI ARABIA INTERCEPTS", 24, 156, 3, INK);
  c.text("HOUTHI MISSILES ON RIYADH", 24, 186, 3, INK);
  const brief = c.wrap(LEAD_BRIEF.toUpperCase(), 2, 560);
  brief.forEach((ln, i) => c.text(ln, 24, 228 + i * 22, 2, INK));
  c.text("REUTERS - 28 NOVEMBER 2026", 24, 228 + brief.length * 22 + 14, 2, RED);
  drawLeadArt(c, 608, 122, 392, 240);
  // Four picture-led panels.
  PANELS.forEach((p, i) => {
    const px = 24 + i * 248, py = 380;
    c.fillRect(px, py, 232, 180, i % 2 === 0 ? TINT_A : TINT_B);
    c.rect(px, py, 232, 180, INK, 2);
    const cx = px + 116;
    if (p.icon === "drone") drawDrone(c, cx, py + 58);
    if (p.icon === "ballot") drawBallot(c, cx, py + 58);
    if (p.icon === "school") drawSchool(c, cx, py + 58);
    if (p.icon === "jet") drawJet(c, cx, py + 58);
    p.lines.forEach((ln, j) => c.textCenter(ln, cx, py + 114 + j * 22, 2, INK));
  });
  // Chip grid: the rest of the day as tiles, one verified story per tile.
  // Pictogram + 2-4 word label at scale 3 (24px glyphs) so the band stays
  // legible at ~300px thumbnail; no sentences, no body copy.
  c.text("THE REST OF THE DAY", 24, 574, 2, INK);
  c.fillRect(24, 600, 976, 2, INK);
  const TILE_W = 317, TILE_H = 40, GAP_X = 12, GAP_Y = 6, COLS = 3;
  const GRID_Y = 610;
  CHIPS.forEach((chip, i) => {
    const row = Math.floor(i / COLS);
    const col = i % COLS;
    const rowCount = Math.min(COLS, CHIPS.length - row * COLS);
    // Integer x0: float coords silently write nowhere in the Uint8Array
    // buffer, which erased the whole centred last row.
    const x0 = 24 + col * (TILE_W + GAP_X) + Math.floor(((COLS - rowCount) * (TILE_W + GAP_X)) / 2);
    const y0 = GRID_Y + row * (TILE_H + GAP_Y);
    c.fillRect(x0, y0, TILE_W, TILE_H, (row + col) % 2 === 0 ? TINT_A : TINT_B);
    c.rect(x0, y0, TILE_W, TILE_H, INK, 2);
    drawChipIcon(c, chip.icon, x0 + 20, y0 + 20);
    // Legibility guard: label must fit the tile at scale 3, never overflow.
    if (c.textWidth(chip.label, 3) > TILE_W - 48) {
      throw new Error(`chip label too wide: ${chip.label}`);
    }
    c.text(chip.label, x0 + 42, y0 + 8, 3, INK);
  });
  // Footer.
  c.fillRect(24, 984, 976, 2, INK);
  c.textCenter(
    "ALL STORIES FIRST REPORTED 28 NOVEMBER 2026 - SOURCES: REUTERS, BBC, AP",
    512, 994, 2, INK,
  );
  return c;
}

function main(): void {
  const out = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  mkdirSync(out, { recursive: true });
  writeFileSync(`${out}/entry.png`, encodePNG(drawPage()));
}
main();
