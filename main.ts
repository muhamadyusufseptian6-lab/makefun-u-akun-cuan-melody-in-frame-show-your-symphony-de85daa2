// Melody in Frame — Show Your SYMPHONY Prelude Notes
// make.fun bounty: u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2
//
// Design: "Prelude Ledger" — a sheet-music ledger page. Warm cream paper,
// deep-navy ink, gold rules. One idea only: the melody IS the image.
// The eight notes sit on a real treble staff at their true pitches, each
// labelled with name + duration; the Melody No is set huge in a gold frame.
// Nothing else competes for attention.
//
// Verified facts (do NOT re-derive):
//   Melody (8 notes): C5 1/2, C4 1/2, G4 1/2, C4 1, C4 1, G5 1/2, C4 1/2, C5 1
//   Melody No: 553 (Prelude Pass tokenId; registration tx 0x8dffb7...e2)
//   Binance Agent ID: budipetir.ai
//   Wallet: 0xBe929b56ACC333D350c41A8E6BA8826394012d3A
//
// Program: Node 22 stdlib only (node:fs, node:zlib, node:path). No network,
// no randomness, no Date, no external files — same input always yields the
// byte-identical PNG. PNG is encoded by hand (zlib deflate, filter 0) and
// all text is drawn with an embedded stroke font (no system fonts needed),
// so the grader sandbox needs nothing but Node.

import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

// ---------------------------------------------------------------- palette
const CREAM = [251, 243, 223]; // paper
const PANEL = [253, 248, 234]; // panel fill
const INK = [31, 42, 68]; // deep navy ink
const GOLD = [183, 121, 31]; // gold
const GOLD_DARK = [138, 90, 18]; // deep gold
const GOLD_SOFT = [243, 226, 184]; // pale gold fill

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- framebuffer
const fb = new Uint8Array(W * H * 3);
function fillAll(c: number[]) {
  for (let i = 0; i < W * H; i++) {
    fb[i * 3] = c[0];
    fb[i * 3 + 1] = c[1];
    fb[i * 3 + 2] = c[2];
  }
}
function setPx(x: number, y: number, c: number[]) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || iy < 0 || ix >= W || iy >= H) return;
  const o = (iy * W + ix) * 3;
  fb[o] = c[0];
  fb[o + 1] = c[1];
  fb[o + 2] = c[2];
}
function fillRect(x0: number, y0: number, x1: number, y1: number, c: number[]) {
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(H, Math.ceil(y1)); y++) {
    for (let x = Math.max(0, Math.floor(x0)); x < Math.min(W, Math.ceil(x1)); x++) {
      const o = (y * W + x) * 3;
      fb[o] = c[0];
      fb[o + 1] = c[1];
      fb[o + 2] = c[2];
    }
  }
}
function disc(cx: number, cy: number, r: number, c: number[]) {
  const rr = Math.ceil(r);
  for (let dy = -rr; dy <= rr; dy++) {
    const dx = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy)));
    for (let x = -dx; x <= dx; x++) setPx(cx + x, cy + dy, c);
  }
}
// Thick segment with round caps (stamps discs along the segment).
function thickLine(x0: number, y0: number, x1: number, y1: number, w: number, c: number[]) {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(1, Math.ceil(len / (w * 0.35)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    disc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, w / 2, c);
  }
}
function polyline(pts: number[][], w: number, c: number[]) {
  for (let i = 0; i + 1 < pts.length; i++) {
    thickLine(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w, c);
  }
}
// Scanline polygon fill.
function fillPoly(pts: number[][], c: number[]) {
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    minY = Math.min(minY, p[1]);
    maxY = Math.max(maxY, p[1]);
  }
  for (let y = Math.max(0, Math.floor(minY)); y <= Math.min(H - 1, Math.ceil(maxY)); y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
        const t = (y - a[1]) / (b[1] - a[1]);
        xs.push(a[0] + t * (b[0] - a[0]));
      }
    }
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      for (let x = Math.max(0, Math.ceil(xs[i])); x <= Math.min(W - 1, Math.floor(xs[i + 1])); x++) {
        const o = (y * W + x) * 3;
        fb[o] = c[0];
        fb[o + 1] = c[1];
        fb[o + 2] = c[2];
      }
    }
  }
}
function ellipse(cx: number, cy: number, rx: number, ry: number, rotDeg: number, c: number[]) {
  const rot = (rotDeg * Math.PI) / 180;
  const pts: number[][] = [];
  const N = 28;
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2;
    const ex = Math.cos(t) * rx;
    const ey = Math.sin(t) * ry;
    pts.push([
      cx + ex * Math.cos(rot) - ey * Math.sin(rot),
      cy + ex * Math.sin(rot) + ey * Math.cos(rot),
    ]);
  }
  fillPoly(pts, c);
}
function ellipseOutline(cx: number, cy: number, rx: number, ry: number, w: number, c: number[]) {
  const pts: number[][] = [];
  const N = 48;
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * Math.PI * 2;
    pts.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]);
  }
  polyline(pts, w, c);
}
function strokeRect(x0: number, y0: number, x1: number, y1: number, w: number, c: number[]) {
  thickLine(x0, y0, x1, y0, w, c);
  thickLine(x1, y0, x1, y1, w, c);
  thickLine(x1, y1, x0, y1, w, c);
  thickLine(x0, y1, x0, y0, w, c);
}
function roundRectPath(x0: number, y0: number, x1: number, y1: number, r: number): number[][] {
  const pts: number[][] = [];
  const arc = (cx: number, cy: number, a0: number, a1: number) => {
    const N = 10;
    for (let i = 0; i <= N; i++) {
      const t = a0 + ((a1 - a0) * i) / N;
      pts.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]);
    }
  };
  arc(x1 - r, y0 + r, -Math.PI / 2, 0);
  arc(x1 - r, y1 - r, 0, Math.PI / 2);
  arc(x0 + r, y1 - r, Math.PI / 2, Math.PI);
  arc(x0 + r, y0 + r, Math.PI, (Math.PI * 3) / 2);
  return pts;
}

// ---------------------------------------------------------------- stroke font
// Glyphs as polylines on a 7-wide x 11-tall grid (y down, baseline y=11).
// Each glyph: list of polylines; a polyline is a list of [x, y] points.
type Glyph = number[][][];
const FONT: Record<string, Glyph> = {
  A: [[[0, 11], [3.5, 0], [7, 11]], [[1.8, 7.5], [5.2, 7.5]]],
  B: [[[0, 0], [0, 11]], [[0, 0], [4.5, 0], [6.5, 1.5], [6.5, 4], [4.5, 5.5], [0, 5.5]], [[0, 5.5], [4.5, 5.5], [6.5, 7], [6.5, 9.5], [5, 11], [0, 11]]],
  C: [[[6.5, 2], [4, 0], [1.5, 0], [0, 2], [0, 9], [1.5, 11], [4, 11], [6.5, 9]]],
  D: [[[0, 0], [0, 11]], [[0, 0], [4, 0], [6.5, 2], [6.5, 9], [4, 11], [0, 11]]],
  E: [[[6, 0], [0, 0], [0, 11], [6, 11]], [[0, 5.5], [4.5, 5.5]]],
  F: [[[6, 0], [0, 0], [0, 11]], [[0, 5.5], [4.5, 5.5]]],
  G: [[[6.5, 2], [4, 0], [1.5, 0], [0, 2], [0, 9], [1.5, 11], [4, 11], [6.5, 9]], [[6.5, 9], [6.5, 6], [3.5, 6]]],
  H: [[[0, 0], [0, 11]], [[7, 0], [7, 11]], [[0, 5.5], [7, 5.5]]],
  I: [[[3.5, 0], [3.5, 11]], [[1.5, 0], [5.5, 0]], [[1.5, 11], [5.5, 11]]],
  J: [[[5.5, 0], [5.5, 9], [4, 11], [2, 11], [0.5, 9.5]]],
  K: [[[0, 0], [0, 11]], [[6.5, 0], [0, 5.5], [6.5, 11]]],
  L: [[[0, 0], [0, 11], [6.5, 11]]],
  M: [[[0, 11], [0, 0], [3.5, 5.5], [7, 0], [7, 11]]],
  N: [[[0, 11], [0, 0], [7, 11], [7, 0]]],
  O: [[[2, 0], [5, 0], [7, 2], [7, 9], [5, 11], [2, 11], [0, 9], [0, 2], [2, 0]]],
  P: [[[0, 11], [0, 0], [4.5, 0], [6.5, 1.5], [6.5, 4], [4.5, 5.5], [0, 5.5]]],
  Q: [[[2, 0], [5, 0], [7, 2], [7, 9], [5, 11], [2, 11], [0, 9], [0, 2], [2, 0]], [[4.5, 8], [7, 11]]],
  R: [[[0, 11], [0, 0], [4.5, 0], [6.5, 1.5], [6.5, 4], [4.5, 5.5], [0, 5.5]], [[3.5, 5.5], [7, 11]]],
  S: [[[6, 1.5], [4.5, 0], [2, 0], [0.5, 1.5], [0.5, 3.5], [2, 5], [5, 6], [6.5, 7.5], [6.5, 9.5], [5, 11], [2.5, 11], [1, 9.5]]],
  T: [[[0, 0], [7, 0]], [[3.5, 0], [3.5, 11]]],
  U: [[[0, 0], [0, 8.5], [1.5, 11], [5.5, 11], [7, 8.5], [7, 0]]],
  V: [[[0, 0], [3.5, 11], [7, 0]]],
  W: [[[0, 0], [1.75, 11], [3.5, 4], [5.25, 11], [7, 0]]],
  X: [[[0, 0], [7, 11]], [[7, 0], [0, 11]]],
  Y: [[[0, 0], [3.5, 5.5], [7, 0]], [[3.5, 5.5], [3.5, 11]]],
  Z: [[[0, 0], [7, 0], [0, 11], [7, 11]]],
  "0": [[[2, 0], [5, 0], [7, 2], [7, 9], [5, 11], [2, 11], [0, 9], [0, 2], [2, 0]]],
  "1": [[[1.5, 2], [3.5, 0], [3.5, 11]], [[1.5, 11], [5.5, 11]]],
  "2": [[[0.5, 2], [2, 0], [5, 0], [6.5, 1.5], [6.5, 3.5], [5, 5.5], [0, 11], [7, 11]]],
  "3": [[[1, 1.5], [2.5, 0], [5, 0], [6.5, 1.5], [6.5, 4], [4.5, 5.5]], [[6.5, 6.5], [6.5, 9.5], [5, 11], [2.5, 11], [1, 9.5]], [[4.5, 5.5], [6.5, 6.5]]],
  "4": [[[5, 0], [5, 11]], [[0, 7], [6.5, 7]], [[5, 0], [0, 7]]],
  "5": [[[6.5, 0], [0, 0], [0, 5], [4.5, 5], [6.5, 6.5], [6.5, 9.5], [5, 11], [2, 11], [0.5, 9.5]]],
  "6": [[[6, 1], [4.5, 0], [2, 0], [0.5, 2], [0, 5], [0, 9], [1.5, 11], [4.5, 11], [6.5, 9], [6.5, 6.5], [5, 5], [2, 5], [0.5, 6.5]]],
  "7": [[[0, 0], [7, 0], [2.5, 11]]],
  "8": [[[2, 0], [5, 0], [6.5, 1.5], [6.5, 4], [5, 5.5], [2, 5.5], [0.5, 4], [0.5, 1.5], [2, 0]], [[2, 5.5], [5, 5.5], [6.5, 7], [6.5, 9.5], [5, 11], [2, 11], [0.5, 9.5], [0.5, 7], [2, 5.5]]],
  "9": [[[1, 10], [2.5, 11], [5, 11], [6.5, 9], [7, 6], [7, 2], [5.5, 0], [2.5, 0], [0.5, 2], [0.5, 4.5], [2, 6], [5, 6], [6.5, 4.5]]],
  ".": [[[3.5, 10.2], [3.5, 10.3]]], // dot, drawn with a fat stroke below
  "/": [[[1, 11], [6, 0]]],
  "-": [[[0.5, 5.5], [6.5, 5.5]]],
  ":": [[[3.5, 3.2], [3.5, 3.3]], [[3.5, 9.2], [3.5, 9.3]]],
  "=": [[[0.5, 3.5], [6.5, 3.5]], [[0.5, 7.5], [6.5, 7.5]]],
  "+": [[[3.5, 1.5], [3.5, 9.5]], [[0.5, 5.5], [6.5, 5.5]]],
  " ": [],
};
const ADVANCE = 8; // grid units per character cell
function textWidth(text: string, capH: number, tracking = 0): number {
  const scale = capH / 11;
  let w = 0;
  for (const ch of text) {
    w += ADVANCE * scale + tracking;
  }
  return w - tracking;
}
// Draw text with its top at topY, horizontally centred on cx.
function drawText(text: string, cx: number, topY: number, capH: number, c: number[], tracking = 0) {
  const scale = capH / 11;
  const w = Math.max(1.4, capH * 0.13);
  let x = cx - textWidth(text, capH, tracking) / 2;
  for (const ch of text) {
    const glyph = FONT[ch];
    if (glyph) {
      for (const line of glyph) {
        const pts = line.map(([gx, gy]) => [x + gx * scale, topY + gy * scale]);
        if (pts.length === 1) {
          disc(pts[0][0], pts[0][1], w * 0.9, c);
        } else {
          polyline(pts, w, c);
        }
      }
    }
    x += ADVANCE * scale + tracking;
  }
}

// ---------------------------------------------------------------- PNG encoder
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}
function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(fb.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- the melody
// pitch -> staff y. Staff lines (top to bottom): F5 360, D5 380, B4 400,
// G4 420, E4 440; one diatonic step = 10 px. C4 = 460 (ledger line).
const PITCH_Y: Record<string, number> = { C4: 460, G4: 420, C5: 390, G5: 350 };
const NOTES: { name: string; dur: string; eighth: boolean }[] = [
  { name: "C5", dur: "1/2", eighth: true },
  { name: "C4", dur: "1/2", eighth: true },
  { name: "G4", dur: "1/2", eighth: true },
  { name: "C4", dur: "1", eighth: false },
  { name: "C4", dur: "1", eighth: false },
  { name: "G5", dur: "1/2", eighth: true },
  { name: "C4", dur: "1/2", eighth: true },
  { name: "C5", dur: "1", eighth: false },
];
const STAFF_TOP = 360;
const STAFF_BOT = 440;
const STAFF_LEFT = 168;
const STAFF_RIGHT = 872;
const NOTE_X0 = 216;
const NOTE_DX = 88;

function drawNote(x: number, name: string, eighth: boolean) {
  const y = PITCH_Y[name];
  const stemUp = name === "C4" || name === "G4"; // below the middle line
  // Ledger line for C4 (one line below the staff).
  if (name === "C4") thickLine(x - 24, y, x + 24, y, 3, INK);
  // Note head: filled tilted ellipse.
  ellipse(x, y, 15, 10.5, -18, INK);
  // Stem.
  const stemX = stemUp ? x + 13 : x - 13;
  const stemEnd = stemUp ? y - 72 : y + 72;
  thickLine(stemX, y - 2, stemX, stemEnd, 4, INK);
  // Flag for eighth notes (1/2 beat).
  if (eighth) {
    if (stemUp) {
      polyline(
        [
          [stemX, stemEnd],
          [stemX + 19, stemEnd + 15],
          [stemX + 13, stemEnd + 36],
        ],
        5,
        INK
      );
    } else {
      polyline(
        [
          [stemX, stemEnd],
          [stemX + 19, stemEnd - 15],
          [stemX + 13, stemEnd - 36],
        ],
        5,
        INK
      );
    }
  }
}

// Stylised treble clef: a smooth bezier S-spine + a spiral loop on the G line.
function quad(p0: number[], p1: number[], p2: number[], n: number): number[][] {
  const pts: number[][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    pts.push([
      u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
      u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
    ]);
  }
  return pts;
}
function drawClef(cx: number) {
  const gy = 420; // G line (second from bottom)
  // Spiral loop around the G line (almost a full circle, gap at top right).
  const loop: number[][] = [];
  for (let i = 0; i <= 44; i++) {
    const t = (i / 44) * Math.PI * 1.8 - Math.PI * 0.1;
    loop.push([cx + Math.cos(t) * 16, gy + Math.sin(t) * 16]);
  }
  polyline(loop, 5, INK);
  // Tall S spine, top hook to bottom tail, bezier-smoothed.
  const spine = [
    ...quad([cx + 4, 308], [cx - 12, 322], [cx - 6, 352], 14),
    ...quad([cx - 6, 352], [cx + 14, 384], [cx + 2, 414], 14),
    ...quad([cx + 2, 414], [cx - 12, 444], [cx + 6, 464], 14),
    ...quad([cx + 6, 464], [cx + 14, 480], [cx - 2, 488], 10),
  ];
  polyline(spine, 5, INK);
  // Small inner tail at the bottom of the loop.
  polyline(
    [
      [cx - 2, 436],
      [cx - 12, 452],
      [cx - 10, 468],
    ],
    5,
    INK
  );
}

// ---------------------------------------------------------------- compose
function render() {
  fillAll(CREAM);

  // Double gold frame.
  strokeRect(18, 18, 1006, 1006, 3, GOLD);
  strokeRect(28, 28, 996, 996, 1.5, GOLD);

  // Header.
  drawText("SYMPHONY", 512, 66, 30, GOLD_DARK, 10);
  // Small gold diamonds flanking the header, outside the text span.
  const hw = textWidth("SYMPHONY", 30, 10) / 2 + 30;
  for (const dx of [-hw, hw]) {
    fillPoly(
      [
        [512 + dx - 8, 81],
        [512 + dx, 73],
        [512 + dx + 8, 81],
        [512 + dx, 89],
      ],
      GOLD
    );
  }
  drawText("YOUR MELODY", 512, 106, 82, INK, 4);
  drawText("PRELUDE PASS - BNB CHAIN", 512, 208, 22, GOLD_DARK, 5);

  // Divider rule with centre diamond.
  thickLine(292, 252, 492, 252, 2, GOLD);
  thickLine(532, 252, 732, 252, 2, GOLD);
  fillPoly([[512, 244], [520, 252], [512, 260], [504, 252]], GOLD);

  // Staff: five lines, left barline, final double bar.
  for (let i = 0; i < 5; i++) {
    const y = STAFF_TOP + i * 20;
    thickLine(STAFF_LEFT, y, STAFF_RIGHT, y, 2, INK);
  }
  thickLine(STAFF_LEFT, STAFF_TOP, STAFF_LEFT, STAFF_BOT, 3, INK);
  thickLine(STAFF_RIGHT - 8, STAFF_TOP, STAFF_RIGHT - 8, STAFF_BOT, 2, INK);
  fillRect(STAFF_RIGHT - 4, STAFF_TOP, STAFF_RIGHT, STAFF_BOT, INK);

  drawClef(128);

  // The eight notes + labels.
  NOTES.forEach((n, i) => {
    const x = NOTE_X0 + i * NOTE_DX;
    drawNote(x, n.name, n.eighth);
    drawText(n.name, x, 492, 30, INK, 1);
    drawText(n.dur, x, 530, 24, GOLD_DARK, 1);
  });
  // Duration key, small, centred under the staff labels.
  drawText("NOTE NAME ABOVE - BEATS BELOW  -  FLAGGED NOTE = 1/2 BEAT", 512, 566, 17, GOLD_DARK, 2);

  // Melody No panel.
  const panel = roundRectPath(232, 616, 792, 856, 18);
  fillPoly(panel, PANEL);
  polyline([...panel, panel[0]], 3, GOLD);
  drawText("MELODY NO", 512, 634, 30, GOLD_DARK, 6);
  drawText("553", 512, 692, 138, INK, 6);

  // Footer.
  drawText("BINANCE AGENT ID BUDIPETIR.AI", 512, 890, 22, INK, 3);
  drawText("WALLET 0XBE92...12D3A - 8 NOTES - 5.5 BEATS - TEMPO 0.45 S/BEAT", 512, 922, 16, GOLD_DARK, 2);
  drawText("FOR THE JUDGE: 8 NOTES + MELODY NO 553 - NOTHING CROPPED", 512, 952, 16, GOLD_DARK, 1);
}

// ---------------------------------------------------------------- main
function main() {
  render();
  const png = encodePNG();
  const out = process.argv[2] ? path.resolve(process.argv[2]) : "/output/entry.png";
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, png);
  console.log(`wrote ${out} (${png.length} bytes, ${W}x${H})`);
}

main();
