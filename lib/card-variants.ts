import type { CardFormat } from "./card";
import type { CardStyle } from "./card-styles";
import { drawCardTextLines, wrapCardText } from "./card-text";
import { number } from "./slides";

const sans = '"Bricolage Grotesque Variable", Arial, sans-serif';
const serif = '"Instrument Serif", Georgia, serif';
const mono = 'ui-monospace, "SF Mono", Consolas, monospace';

type Box = readonly [x: number, y: number, width: number, height: number];
type TitleBox = readonly [x: number, y: number, width: number, height: number, fontSize: number, lines: number];
type Illustration = "anime-chapter" | "doomsday" | "creature-card" | "after-dark";
type Headline = "display" | "stacked" | "serif" | "manga" | "metal";
type Metric = readonly [label: string, value: number];

type CardContent = {
  year: number;
  title: string;
  kicker: string;
  highlight: string;
  quick: boolean;
  stats: Metric[];
  source: string;
  project: string;
};

type Palette = { paper: string; ink: string; soft: string; value: string; rule: string };

// Draw at half the export size so the same type and line sizes work across formats.
const frames = {
  story: { w: 540, h: 960, margin: 38, brand: 55, footer: 929, stats: [38, 758, 464, 144], columns: 2 },
  post: { w: 540, h: 540, margin: 33, brand: 42, footer: 517, stats: [33, 411, 474, 84], columns: 4 },
  wide: { w: 800, h: 450, margin: 48, brand: 39, footer: 429, stats: [48, 345, 704, 62], columns: 4 },
} as const;
type Frame = (typeof frames)[CardFormat];

const sleeve = {
  palette: { paper: "#edac85", ink: "#2c202a", soft: "#4d3034", value: "#fff0d4", rule: "#432c3780" },
  title: {
    story: [38, 458, 420, 277, 83, 3],
    post: [33, 184, 229, 202, 63, 3],
    wide: [48, 113, 360, 198, 82, 2],
  },
  record: { story: [408, 323, 210], post: [453, 241, 183], wide: [635, 198, 178] },
} as const;

const orbit = {
  palette: { paper: "#142631", ink: "#f3f4e6", soft: "#c3d1c8", value: "#d7eda6", rule: "#c5e1a861" },
  title: {
    story: [38, 137, 464, 171, 86, 2],
    post: [33, 111, 449, 126, 73, 2],
    wide: [48, 112, 374, 141, 84, 2],
  },
  map: { story: [270, 522, 190], post: [372, 329, 146], wide: [587, 220, 176] },
  stats: { story: [38, 758, 464, 116], post: [33, 244, 154, 245], wide: [48, 295, 352, 111] },
} as const;

const illustrated: Record<Illustration, {
  palette: Palette;
  headline: Headline;
  art: Record<CardFormat, Box>;
  title: Record<CardFormat, TitleBox>;
}> = {
  "anime-chapter": {
    palette: { paper: "#f5eeff", ink: "#25174e", soft: "#4d3776", value: "#512da5", rule: "#533595a0" },
    headline: "manga",
    art: { story: [38, 101, 464, 442], post: [33, 74, 474, 224], wide: [420, 74, 332, 249] },
    title: { story: [38, 596, 464, 142, 68, 2], post: [33, 344, 474, 62, 47, 2], wide: [48, 125, 344, 190, 63, 3] },
  },
  doomsday: {
    palette: { paper: "#11150f", ink: "#f7f1df", soft: "#e4d5b3", value: "#e3e8b3", rule: "#c9ab7195" },
    headline: "metal",
    art: { story: [0, 0, 540, 899], post: [0, 0, 540, 540], wide: [414, 0, 386, 450] },
    title: { story: [38, 557, 464, 176, 88, 2], post: [33, 300, 438, 102, 62, 2], wide: [48, 151, 406, 169, 80, 2] },
  },
  "creature-card": {
    palette: { paper: "#e8efdb", ink: "#24362e", soft: "#425a50", value: "#28584b", rule: "#4f77668c" },
    headline: "display",
    art: { story: [38, 261, 464, 461], post: [33, 144, 474, 231], wide: [422, 72, 330, 254] },
    title: { story: [38, 112, 464, 128, 65, 2], post: [33, 84, 474, 57, 48, 1], wide: [48, 132, 352, 173, 72, 3] },
  },
  "after-dark": {
    palette: { paper: "#170f16", ink: "#fae7dc", soft: "#e3b6aa", value: "#ffd5c8", rule: "#c9747893" },
    headline: "serif",
    art: { story: [0, 99, 540, 750], post: [0, 65, 540, 390], wide: [0, 52, 800, 355] },
    title: { story: [38, 474, 464, 232, 103, 2], post: [33, 252, 381, 147, 73, 2], wide: [48, 138, 416, 177, 86, 2] },
  },
};

function text(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, font: string, fill: string | CanvasGradient, maxWidth: number) {
  ctx.font = font;
  ctx.fillStyle = fill;
  ctx.fillText(value, x, y, maxWidth);
}

function rule(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, 1);
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
}

function drawMasthead(ctx: CanvasRenderingContext2D, frame: Frame, data: CardContent, palette: Palette, edition = `${data.year}`) {
  text(ctx, "LinkedIn Wrapped", frame.margin, frame.brand, `700 16px ${sans}`, palette.ink, frame.w * .42);
  ctx.textAlign = "right";
  text(ctx, edition, frame.w - frame.margin, frame.brand, `500 13px ${mono}`, palette.ink, frame.w * .44);
  ctx.textAlign = "left";
  rule(ctx, frame.margin, frame.brand + 13, frame.w - frame.margin * 2, palette.rule);
}

function drawFooter(ctx: CanvasRenderingContext2D, frame: Frame, data: CardContent, palette: Palette) {
  const inner = frame.w - frame.margin * 2;
  text(ctx, data.source, frame.margin, frame.footer, `500 12px ${mono}`, palette.soft, data.project ? inner * .43 : inner);
  if (data.project) {
    ctx.textAlign = "right";
    text(ctx, data.project, frame.w - frame.margin, frame.footer, `500 12px ${mono}`, palette.soft, inner * .53);
    ctx.textAlign = "left";
  }
}

function drawHeadline(ctx: CanvasRenderingContext2D, box: TitleBox, data: CardContent, palette: Palette, face: Headline) {
  const [x, y, width, height, preferredSize, limit] = box;
  const descriptionHeight = data.highlight ? 35 : 0;
  const slanted = face === "manga" || face === "metal";
  const title = slanted && !data.quick ? data.title.toUpperCase() : data.title;
  const serifTail = face === "serif" && !data.quick;
  const words = title.split(/\s+/);
  const italicWord = serifTail ? words.pop() : undefined;
  const main = words.join(" ");
  const font = (size: number) => face === "serif" ? `400 ${size}px ${serif}` : `${slanted ? "italic " : ""}800 ${size}px ${sans}`;

  let size = Math.min(preferredSize, Math.max(21, (height - descriptionHeight) / .84));
  let lines: string[] = [];
  const leading = .88;
  for (;;) {
    ctx.font = font(size);
    lines = face === "stacked" && !data.quick && words.length <= limit ? words : wrapCardText(ctx, main, width);
    if (italicWord) lines.push(italicWord);
    const linesFit = lines.length <= limit && size * (.76 + (lines.length - 1) * leading) <= height - descriptionHeight;
    if (linesFit || size <= 23) break;
    size = Math.max(23, size - 3);
  }

  text(ctx, data.kicker, x, y - 13, `500 13px ${mono}`, palette.soft, width);
  const visible = lines.slice(0, limit);
  if (lines.length > limit) visible[limit - 1] += "…";
  visible.forEach((line, index) => {
    const italic = italicWord === line && index === lines.length - 1;
    const baseline = y + size * (.76 + index * leading);
    let fill: string | CanvasGradient = italic ? palette.value : palette.ink;
    if (face === "metal") {
      const silver = ctx.createLinearGradient(0, baseline - size * .75, 0, baseline + size * .09);
      silver.addColorStop(0, "#ffffff");
      silver.addColorStop(.48, "#e0f1e5");
      silver.addColorStop(.52, "#b0d0bf");
      silver.addColorStop(1, "#e4f5e8");
      fill = silver;
    }
    text(ctx, line, x, baseline, italic ? `italic 400 ${size}px ${serif}` : font(size), fill, width);
  });
  if (data.highlight) {
    ctx.font = `540 14px ${sans}`;
    ctx.fillStyle = palette.soft;
    drawCardTextLines(ctx, data.highlight, x, y + height - 18, width, 16, 2);
  }
}

function drawStats(ctx: CanvasRenderingContext2D, box: Box, stats: Metric[], palette: Palette, columns: number) {
  const [x, y, width, height] = box;
  rule(ctx, x, y + height, width, palette.rule);
  if (!stats.length) return;
  rule(ctx, x, y, width, palette.rule);
  const count = Math.min(columns, stats.length);
  const gap = 12;
  const colWidth = (width - gap * (count - 1)) / count;
  const rowHeight = height / Math.ceil(stats.length / count);
  const valueSize = Math.min(rowHeight * .53, 47);
  const labelSize = Math.min(rowHeight * .20, 15);

  stats.forEach(([label, value], index) => {
    const left = x + index % count * (colWidth + gap);
    const rowTop = y + Math.floor(index / count) * rowHeight;
    const baseline = rowTop + rowHeight * .49;
    text(ctx, number.format(value), left, baseline, `780 ${valueSize}px ${sans}`, palette.value, colWidth);
    ctx.fillStyle = palette.soft;
    ctx.font = `550 ${labelSize}px ${sans}`;
    drawCardTextLines(ctx, label, left, baseline + labelSize * 1.28, colWidth, labelSize, 2);
  });
}

function drawRecordSleeve(ctx: CanvasRenderingContext2D, frame: Frame, data: CardContent, format: CardFormat) {
  const palette = sleeve.palette;
  const wash = ctx.createLinearGradient(0, 0, frame.w, frame.h);
  wash.addColorStop(0, "#d98476");
  wash.addColorStop(.55, palette.paper);
  wash.addColorStop(1, "#f4cb96");
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, frame.w, frame.h);

  const [x, y, radius] = sleeve.record[format];
  const vinyl = ctx.createLinearGradient(x - radius, y - radius, x + radius, y + radius);
  vinyl.addColorStop(0, "#211725");
  vinyl.addColorStop(.5, "#4d3947");
  vinyl.addColorStop(.65, "#2b202d");
  vinyl.addColorStop(1, "#201721");
  circle(ctx, x, y, radius);
  ctx.fillStyle = vinyl;
  ctx.fill();
  ctx.strokeStyle = "#ffdcbd25";
  ctx.lineWidth = .8;
  for (let ring = radius * .38; ring < radius; ring += 5) {
    circle(ctx, x, y, ring);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-.24);
  circle(ctx, 0, 0, radius * .326);
  ctx.fillStyle = "#efc281";
  ctx.fill();
  circle(ctx, 0, 0, radius * .298);
  ctx.strokeStyle = "#5b3b40";
  ctx.stroke();
  circle(ctx, 0, -radius * .105, 3);
  ctx.fillStyle = palette.ink;
  ctx.fill();
  ctx.textAlign = "center";
  text(ctx, String(data.year), 0, radius * .118, `780 ${radius * .205}px ${sans}`, palette.ink, radius * .55);
  ctx.restore();

  drawMasthead(ctx, frame, data, palette);
  drawHeadline(ctx, sleeve.title[format], data, palette, "stacked");
  const [left, top, width, height] = frame.stats;
  ctx.fillStyle = "#2d212b";
  ctx.fillRect(left, top, width, height);
  drawStats(ctx, [left + 12, top + 6, width - 24, height - 12], data.stats, { ...palette, soft: "#f2d3c5", rule: "#2d212b" }, frame.columns);
  drawFooter(ctx, frame, data, palette);
}

function drawConstellation(ctx: CanvasRenderingContext2D, frame: Frame, data: CardContent, format: CardFormat) {
  const palette = orbit.palette;
  const [x, y, radius] = orbit.map[format];
  const sky = ctx.createRadialGradient(x, y, 0, x, y, frame.w * .75);
  sky.addColorStop(0, "#38534a");
  sky.addColorStop(1, "#10202c");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, frame.w, frame.h);
  ctx.fillStyle = "#d6eac638";
  for (let column = 19; column < frame.w; column += 39) {
    for (let row = 19; row < frame.h; row += 39) ctx.fillRect(column, row, 1, 1);
  }
  ctx.strokeStyle = "#c4dea773";
  ctx.lineWidth = .8;
  for (const ratio of [.55, .73, .94, 1]) {
    circle(ctx, x, y, radius * ratio);
    ctx.stroke();
  }
  ctx.fillStyle = "#d7eda6";
  for (const [angle, ring, size] of [[-.82, .85, 4], [1.1, .73, 3], [2.74, .94, 3], [-1.37, .73, 2.5], [.41, .94, 2.5]]) {
    circle(ctx, x + Math.cos(angle) * radius * ring, y + Math.sin(angle) * radius * ring, size);
    ctx.fill();
  }

  circle(ctx, x, y, radius * .54);
  ctx.fillStyle = "#d7eda6";
  ctx.fill();
  const connection = data.stats.findIndex(([label]) => label === "New connections");
  const selected = Math.max(0, connection);
  const feature = data.stats[selected];
  ctx.textAlign = "center";
  if (feature) {
    text(ctx, feature[0], x, y - 20, `600 15px ${sans}`, "#22332b", radius * .85);
    text(ctx, number.format(feature[1]), x, y + radius * .24, `800 ${radius * .43}px ${sans}`, "#22332b", radius * .87);
  } else {
    text(ctx, String(data.year), x, y + 19, `400 ${radius * .40}px ${serif}`, "#22332b", radius * .87);
  }
  ctx.textAlign = "left";
  drawMasthead(ctx, frame, data, palette);
  drawHeadline(ctx, orbit.title[format], data, palette, "serif");
  drawStats(ctx, orbit.stats[format], data.stats.filter((_, index) => index !== selected), palette, format === "post" ? 1 : 3);
  drawFooter(ctx, frame, data, palette);
}

function drawCover(ctx: CanvasRenderingContext2D, image: HTMLImageElement, box: Box, focusX = .5, focusY = .5) {
  const [x, y, width, height] = box;
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const cropWidth = width / scale;
  const cropHeight = height / scale;
  ctx.drawImage(image, (image.naturalWidth - cropWidth) * focusX, (image.naturalHeight - cropHeight) * focusY,
    cropWidth, cropHeight, x, y, width, height);
}

function drawFade(ctx: CanvasRenderingContext2D, frame: Frame, box: Box, color: string) {
  const [, y, , height] = box;
  const vertical = ctx.createLinearGradient(0, y, 0, y + height);
  vertical.addColorStop(0, color);
  vertical.addColorStop(.11, `${color}00`);
  vertical.addColorStop(.70, `${color}00`);
  vertical.addColorStop(1, color);
  ctx.fillStyle = vertical;
  ctx.fillRect(0, y, frame.w, height);
  const side = ctx.createLinearGradient(0, 0, frame.w * .78, 0);
  side.addColorStop(0, `${color}df`);
  side.addColorStop(1, `${color}00`);
  ctx.fillStyle = side;
  ctx.fillRect(0, y, frame.w, height);
}

function drawDoomsdayBackground(ctx: CanvasRenderingContext2D, frame: Frame, art: Box, artwork: HTMLImageElement, color: string) {
  const [x] = art;
  drawCover(ctx, artwork, art, .5, .39);

  const shade = ctx.createLinearGradient(0, 0, 0, frame.h);
  shade.addColorStop(0, `${color}91`);
  shade.addColorStop(.18, `${color}00`);
  shade.addColorStop(.47, `${color}00`);
  shade.addColorStop(.77, `${color}b9`);
  shade.addColorStop(1, color);
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, frame.w, frame.h);

  // The wide crop keeps the portrait at its native proportions and blends it into the text area.
  const edge = ctx.createLinearGradient(x, 0, x ? x + 154 : frame.w * .73, 0);
  edge.addColorStop(0, x ? color : `${color}96`);
  edge.addColorStop(1, `${color}00`);
  ctx.fillStyle = edge;
  ctx.fillRect(x, 0, frame.w - x, frame.h);

  const trim = ctx.createLinearGradient(0, 0, frame.w, 0);
  trim.addColorStop(0, "#394531");
  trim.addColorStop(.60, "#e5c47d");
  trim.addColorStop(1, "#846a42");
  ctx.fillStyle = trim;
  ctx.fillRect(0, 0, frame.w, 3);
}

function drawIllustration(ctx: CanvasRenderingContext2D, frame: Frame, data: CardContent, format: CardFormat, style: Illustration, artwork: HTMLImageElement) {
  const design = illustrated[style];
  const { palette } = design;
  const art = design.art[format];
  const [x, y, width, height] = art;
  ctx.fillStyle = palette.paper;
  ctx.fillRect(0, 0, frame.w, frame.h);

  if (style === "anime-chapter") {
    ctx.fillStyle = "#6d40d3";
    ctx.fillRect(0, 0, frame.w, 6);
    ctx.save();
    ctx.strokeStyle = "#9472ce26";
    ctx.lineWidth = 1;
    for (let diagonal = -frame.h; diagonal < frame.w; diagonal += 7) {
      ctx.beginPath();
      ctx.moveTo(diagonal, frame.h);
      ctx.lineTo(diagonal + frame.h, 0);
      ctx.stroke();
    }
    ctx.restore();
    drawCover(ctx, artwork, art, .72, .32);
  } else if (style === "creature-card") {
    const foil = ctx.createLinearGradient(0, 0, frame.w, frame.h);
    foil.addColorStop(0, "#a9c9a4");
    foil.addColorStop(.30, "#f1e6ab");
    foil.addColorStop(.58, "#adace0");
    foil.addColorStop(.80, "#d6e8ad");
    foil.addColorStop(1, "#b990bb");
    ctx.strokeStyle = foil;
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, frame.w - 6, frame.h - 6);
    ctx.fillStyle = "#cfdbb7";
    ctx.fillRect(x - 4, y - 4, width + 8, height + 8);
    drawCover(ctx, artwork, art, .50, .46);
  } else if (style === "doomsday") {
    drawDoomsdayBackground(ctx, frame, art, artwork, palette.paper);
  } else {
    drawCover(ctx, artwork, art, .66, .48);
    drawFade(ctx, frame, art, palette.paper);
    rule(ctx, frame.margin, frame.brand - 23, frame.w - frame.margin * 2, palette.rule);
  }

  drawMasthead(ctx, frame, data, palette, style === "doomsday" ? `DOOMSDAY EDITION · ${data.year}` : undefined);
  drawHeadline(ctx, design.title[format], data, palette, design.headline);
  drawStats(ctx, frame.stats, data.stats, palette, frame.columns);
  drawFooter(ctx, frame, data, palette);
}

export function drawCardVariant(ctx: CanvasRenderingContext2D, format: CardFormat, style: Exclude<CardStyle, "annual">, data: CardContent, artwork?: HTMLImageElement) {
  ctx.scale(2, 2);
  const frame = frames[format];
  if (style === "record-sleeve") drawRecordSleeve(ctx, frame, data, format);
  else if (style === "constellation") drawConstellation(ctx, frame, data, format);
  else if (artwork) drawIllustration(ctx, frame, data, format, style, artwork);
  else throw new Error("Card artwork could not load.");
}
