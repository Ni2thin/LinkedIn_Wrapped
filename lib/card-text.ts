export function wrapCardText(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function drawCardTextLines(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, leading: number, maxLines: number) {
  const lines = wrapCardText(ctx, text, width);
  if (lines.length > maxLines) lines[maxLines - 1] += "…";
  lines.slice(0, maxLines).forEach((line, index) => ctx.fillText(line, x, y + leading * index, width));
}
