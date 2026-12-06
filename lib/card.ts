import { isProfileRecap, type Recap } from "./profile-recap";
import { activityLabels, number } from "./slides";
import { defaultCardStyle, type CardStyle } from "./card-styles";
import { drawCardTextLines, wrapCardText } from "./card-text";
import { drawCardVariant } from "./card-variants";

export const formats = {
  story: { name: "Story", width: 1080, height: 1920, description: "Vertical story" },
  post: { name: "Post", width: 1080, height: 1080, description: "Square social post" },
  wide: { name: "Wide", width: 1600, height: 900, description: "Wide social post" },
};
export type CardFormat = keyof typeof formats;

export function getCardMetrics(report: Recap) {
  if (isProfileRecap(report)) return report.stats.map(({ label, value }) => [label, value] as const);
  const main = (["connections", "posts", "messages", "comments", "reactions", "jobs"] as const)
    .filter((kind) => report.counts[kind] !== undefined)
    .slice(0, 3)
    .map((kind) => [activityLabels[kind], report.counts[kind] ?? 0] as const);
  return [...main, ["Active days", report.days] as const];
}

const ink = "#382335";
const mutedInk = "#684955";
const display = '"Bricolage Grotesque Variable", Arial, sans-serif';
const serif = '"Instrument Serif", Georgia, serif';
const mono = 'ui-monospace, "SF Mono", Consolas, monospace';

const annualLayouts = {
  story: {
    margin: 78, masthead: 90, mastheadHeight: 96, footer: 1850,
    eyebrow: 902, title: 1062, titleWidth: 924, titleSize: 188, nameSize: 147, highlight: 1356,
    arch: { x: 310, y: 247, width: 460, height: 592 },
    metrics: { top: 1477, bottom: 1778, columns: 2, size: 77 },
  },
  post: {
    margin: 71, masthead: 71, mastheadHeight: 89, footer: 1036,
    eyebrow: 267, title: 416, titleWidth: 585, titleSize: 171, nameSize: 126, highlight: 640,
    arch: { x: 695, y: 259, width: 314, height: 410 },
    metrics: { top: 743, bottom: 978, columns: 4, size: 100 },
  },
  wide: {
    margin: 101, masthead: 61, mastheadHeight: 83, footer: 856,
    eyebrow: 227, title: 361, titleWidth: 945, titleSize: 176, nameSize: 131, highlight: 563,
    arch: { x: 1137, y: 173, width: 362, height: 463 },
    metrics: { top: 660, bottom: 806, columns: 4, size: 75 },
  },
};

type AnnualLayout = (typeof annualLayouts)[CardFormat];

function archPath(x: number, y: number, width: number, height: number) {
  const path = new Path2D();
  const radius = width / 2;
  path.moveTo(x, y + height);
  path.lineTo(x, y + radius);
  path.arc(x + radius, y + radius, radius, Math.PI, 0);
  path.lineTo(x + width, y + height);
  path.closePath();
  return path;
}

function drawArch(ctx: CanvasRenderingContext2D, { x, y, width, height }: AnnualLayout["arch"]) {
  const centerX = x + width / 2;
  const glowY = y + height * .39;
  const inkWash = ctx.createRadialGradient(centerX, glowY, 0, centerX, glowY, height * .62);
  inkWash.addColorStop(0, "#ffd8ad");
  inkWash.addColorStop(.4, "#c58382");
  inkWash.addColorStop(.8, "#854b61");
  inkWash.addColorStop(1, "#62334b");
  ctx.fillStyle = inkWash;
  ctx.fill(archPath(x, y, width, height));

  const layers = [
    { inset: .085, fill: "#ffdfb361", edge: "#ffebc987" },
    { inset: .145, fill: inkWash, edge: "#ffcda249" },
    { inset: .204, fill: "#4b244737", edge: "#ffe9be88" },
  ];
  ctx.lineWidth = 2;
  for (const layer of layers) {
    const inset = width * layer.inset;
    const path = archPath(x + inset, y + inset, width - inset * 2, height - inset * 2);
    ctx.fillStyle = layer.fill;
    ctx.strokeStyle = layer.edge;
    ctx.fill(path);
    ctx.stroke(path);
  }

  const centerY = y + height * .51;
  const ray = width * .174;
  const join = ray * .22;
  ctx.beginPath();
  ctx.moveTo(centerX, centerY - ray);
  ctx.lineTo(centerX + join, centerY - join);
  ctx.lineTo(centerX + ray, centerY);
  ctx.lineTo(centerX + join, centerY + join);
  ctx.lineTo(centerX, centerY + ray);
  ctx.lineTo(centerX - join, centerY + join);
  ctx.lineTo(centerX - ray, centerY);
  ctx.lineTo(centerX - join, centerY - join);
  ctx.closePath();
  ctx.save();
  ctx.shadowColor = "#fff0cba0";
  ctx.shadowBlur = width * .065;
  ctx.fillStyle = "#fff1d4";
  ctx.fill();
  ctx.restore();
}

function drawMetrics(ctx: CanvasRenderingContext2D, entries: ReturnType<typeof getCardMetrics>, layout: AnnualLayout, width: number) {
  const { top, bottom, columns, size } = layout.metrics;
  ctx.fillStyle = ink;
  ctx.fillRect(layout.margin, bottom, width, 2);
  if (!entries.length) return;
  ctx.fillRect(layout.margin, top, width, 2);

  const count = Math.min(columns, entries.length);
  const gap = 27;
  const columnWidth = (width - gap * (count - 1)) / count;
  const rows = Math.ceil(entries.length / count);
  const rowHeight = (bottom - top) / rows;
  const labelSize = size > 90 ? 34 : 30;
  const labelLeading = labelSize * 1.02;
  entries.forEach(([label, value], index) => {
    const x = layout.margin + (index % count) * (columnWidth + gap);
    // Reserve two lines in every column to keep the numbers aligned.
    const baseline = top + Math.floor(index / count) * rowHeight + (rowHeight + size * .72 - labelLeading * 2) / 2;
    ctx.font = `780 ${size}px ${display}`;
    ctx.fillStyle = ink;
    ctx.fillText(number.format(value), x, baseline, columnWidth);
    ctx.font = `550 ${labelSize}px ${display}`;
    ctx.fillStyle = mutedInk;
    drawCardTextLines(ctx, label, x, baseline + labelLeading * 1.18, columnWidth, labelLeading, 2);
  });
}

export function drawCard(canvas: HTMLCanvasElement, report: Recap, format: CardFormat, project: string, style: CardStyle = defaultCardStyle, artwork?: HTMLImageElement) {
  const { width, height } = formats[format];
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Card rendering is unavailable.");

  const quick = isProfileRecap(report);
  const source = quick ? "Self-reported recap" : report.demo ? "Demo data" : "Based on imported files";
  if (style !== "annual") {
    drawCardVariant(ctx, format, style, {
      year: report.year,
      title: quick ? report.name || "My LinkedIn Wrapped" : report.title,
      kicker: quick ? "My year in review" : "My LinkedIn personality",
      highlight: quick ? report.highlight : "",
      quick,
      stats: getCardMetrics(report),
      source,
      project,
    }, artwork);
    return;
  }

  const layout = annualLayouts[format];
  const { margin, masthead, mastheadHeight, eyebrow, title, titleWidth, titleSize, nameSize, highlight, footer } = layout;
  const textWidth = width - margin * 2;
  const right = width - margin;
  const paper = ctx.createLinearGradient(0, 0, width, height);
  paper.addColorStop(0, "#f8efdf");
  paper.addColorStop(1, "#eee3cf");
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#633b440c";
  for (let y = 1; y < height; y += 9) ctx.fillRect(0, y, width, 2);

  ctx.fillStyle = ink;
  ctx.fillRect(margin, masthead, textWidth, 2);
  ctx.fillRect(margin, masthead + mastheadHeight, textWidth, 2);
  const headerBaseline = masthead + mastheadHeight * .62;
  ctx.font = `700 32px ${display}`;
  ctx.fillText("LinkedIn Wrapped", margin, headerBaseline);
  ctx.font = `500 27px ${mono}`;
  ctx.textAlign = "right";
  ctx.fillText(`${report.year} Edition`, right, headerBaseline);
  ctx.textAlign = "left";
  drawArch(ctx, layout.arch);

  ctx.fillStyle = mutedInk;
  ctx.font = `500 27px ${mono}`;
  ctx.fillText(quick ? "My year in review" : "My LinkedIn personality", margin, eyebrow, titleWidth);
  ctx.fillStyle = ink;
  if (quick) {
    ctx.font = `400 ${nameSize}px ${serif}`;
    drawCardTextLines(ctx, report.name || "My LinkedIn Wrapped", margin, title, titleWidth, nameSize * .86, 2);
    ctx.font = `500 29px ${display}`;
    ctx.fillStyle = mutedInk;
    if (report.highlight) drawCardTextLines(ctx, report.highlight, margin, highlight, titleWidth, 35, 3);
  } else {
    const words = report.title.split(/\s+/);
    const last = words.pop() ?? "";
    const leading = titleSize * .81;
    ctx.font = `400 ${titleSize}px ${serif}`;
    const lines = wrapCardText(ctx, words.join(" "), titleWidth);
    lines.forEach((line, index) => ctx.fillText(line, margin, title + index * leading, titleWidth));
    ctx.font = `italic 400 ${titleSize}px ${serif}`;
    ctx.fillText(last, margin, title + lines.length * leading, titleWidth);
  }

  drawMetrics(ctx, getCardMetrics(report), layout, textWidth);
  ctx.font = `500 25px ${mono}`;
  ctx.fillStyle = mutedInk;
  ctx.fillText(source, margin, footer, project ? textWidth * .4 : textWidth);
  if (project) {
    ctx.textAlign = "right";
    ctx.fillText(project, right, footer, textWidth * .56);
  }
}
