export const kindNames = {
  connections: "Connections",
  posts: "Posts",
  messages: "Messages",
  comments: "Comments",
  reactions: "Reactions",
  jobs: "Job applications",
};

export type Kind = keyof typeof kindNames;

type Activity = { kind: Kind; date: number; timed: boolean; company?: string; reaction?: string };
type ExportFile = { name: string; text: string };
type RankedItem = [string, number];

const schemas = {
  connections: ["connected on", "connected at", "date"],
  posts: ["date", "created at", "published at", "shared date", "time", "timestamp"],
  messages: ["date", "sent at", "timestamp"],
  comments: ["date", "created at", "message date", "timestamp"],
  reactions: ["date", "created at", "timestamp"],
  jobs: ["application date", "date", "applied at", "timestamp"],
};

const maxFileSize = 64 * 1024 * 1024;
const day = 86_400_000;
const normalize = (value: string) => value.trim().toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ");

function fileKind(name: string): Kind | undefined {
  const base = name.split(/[\\/]/).at(-1) ?? name;
  const key = normalize(base.replace(/\.csv$/i, ""));
  if (/^connections$/.test(key)) return "connections";
  if (/^(shares|posts|member posts)$/.test(key)) return "posts";
  if (/^messages$/.test(key)) return "messages";
  if (/^comments$/.test(key)) return "comments";
  if (/^(reactions|likes)$/.test(key)) return "reactions";
  if (/^(job applications|jobs applied|applied jobs)$/.test(key)) return "jobs";
}

export function parseCsv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const content = text.replace(/^\uFEFF/, "");
  for (let index = 0; index < content.length; index += 1) {
    const char = content[index];
    if (char === '"') {
      if (quoted && content[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (quoted || field.length === 0) {
        quoted = !quoted;
      } else {
        field += char;
      }
    } else if (!quoted && char === ",") {
      row.push(field);
      field = "";
    } else if (!quoted && (char === "\n" || char === "\r")) {
      row.push(field);
      if (row.some((value) => value.trim())) rows.push(row);
      row = [];
      field = "";
      if (char === "\r" && content[index + 1] === "\n") index += 1;
    } else {
      field += char;
    }
  }
  if (quoted) throw new Error("A CSV file ends inside a quoted field. Try a fresh copy of the archive.");
  row.push(field);
  if (row.some((value) => value.trim())) rows.push(row);
  return rows;
}

function parseDate(value?: string) {
  if (!value || !value.trim() || !/\d{4}/.test(value)) return NaN;
  const text = value.trim();
  const dateTime = text.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)(?:\s*(UTC|Z|[+-]\d{2}:?\d{2}))?$/i);
  if (dateTime) return Date.parse(`${dateTime[1]}T${dateTime[2]}${dateTime[3]?.toUpperCase() === "UTC" ? "Z" : dateTime[3] || "Z"}`);
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return Date.parse(text);
  return Date.parse(/(?:GMT|UTC|[+-]\d{4})/i.test(text) ? text : `${text} UTC`);
}

function parseEvents(file: ExportFile, kind: Kind) {
  const rows = parseCsv(file.text);
  if (!rows.length) return { kind, events: [], skipped: 0 };
  const headers = rows.findIndex((row, index) => index < 18 && row.some((value) => schemas[kind].includes(normalize(value))));
  if (headers < 0) throw new Error(`${file.name.split("/").at(-1)} is missing a recognized date column.`);
  const columns = rows[headers].map(normalize);
  const dateIndex = schemas[kind].map((name) => columns.indexOf(name)).find((index) => index >= 0) ?? 0;
  const companyIndex = columns.findIndex((name) => ["company", "company name", "organization"].includes(name));
  const typeIndex = columns.findIndex((name) => ["type", "reaction type"].includes(name));
  let skipped = 0;
  const events: (Activity & { key: string })[] = [];
  const rowsSeen = new Set();

  for (const row of rows.slice(headers + 1)) {
    const key = JSON.stringify(row);
    if (rowsSeen.has(key)) continue;
    rowsSeen.add(key);
    const date = parseDate(row[dateIndex]);
    if (!Number.isFinite(date)) {
      skipped += 1;
      continue;
    }
    events.push({ kind, date, timed: /\d{1,2}:\d{2}/.test(row[dateIndex]), company: kind === "connections" ? row[companyIndex]?.trim() : undefined,
      reaction: kind === "reactions" ? row[typeIndex]?.trim() : undefined, key });
  }
  return { kind, events, skipped };
}

async function inflate(data: Uint8Array<ArrayBuffer>, size: number) {
  let stream;
  try {
    stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  } catch {
    throw new Error("This browser can’t open compressed ZIP files. Extract your archive and select the CSV files.");
  }
  const reader = stream.getReader();
  const output = new Uint8Array(size);
  let position = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (position + value.length > size) {
        await reader.cancel();
        throw new Error("The archive reports an incorrect file size.");
      }
      output.set(value, position);
      position += value.length;
    }
  } finally {
    reader.releaseLock();
  }
  if (position !== size) throw new Error("A CSV inside the ZIP is incomplete.");
  return output;
}

async function readZip(file: File, budget: { remaining: number }) {
  const zipError = "The ZIP could not be read. Try extracting the archive and selecting the CSV files.";
  const endSlice = await file.slice(Math.max(0, file.size - 65_557)).arrayBuffer();
  const endView = new DataView(endSlice);
  let end = endView.byteLength - 22;
  while (end >= 0) {
    if (endView.getUint32(end, true) === 0x06054b50 && end + 22 + endView.getUint16(end + 20, true) === endView.byteLength) break;
    end -= 1;
  }
  if (end < 0 || endView.getUint16(end + 4, true) || endView.getUint16(end + 6, true)) throw new Error(zipError);
  const count = endView.getUint16(end + 10, true);
  const directorySize = endView.getUint32(end + 12, true);
  const offset = endView.getUint32(end + 16, true);
  if (count === 65535 || directorySize > 16 * 1024 * 1024 || offset + directorySize > file.size) throw new Error(zipError);
  const directory = new DataView(await file.slice(offset, offset + directorySize).arrayBuffer());
  const decoder = new TextDecoder();
  const result = [];
  let cursor = 0;
  for (let index = 0; index < count; index += 1) {
    if (cursor + 46 > directory.byteLength || directory.getUint32(cursor, true) !== 0x02014b50) throw new Error(zipError);
    const flags = directory.getUint16(cursor + 8, true);
    const method = directory.getUint16(cursor + 10, true);
    const length = directory.getUint32(cursor + 20, true);
    const size = directory.getUint32(cursor + 24, true);
    const nameLength = directory.getUint16(cursor + 28, true);
    const entryOffset = directory.getUint32(cursor + 42, true);
    const nameStart = cursor + 46;
    cursor = nameStart + nameLength + directory.getUint16(cursor + 30, true) + directory.getUint16(cursor + 32, true);
    if (cursor > directory.byteLength) throw new Error(zipError);
    const name = decoder.decode(new Uint8Array(directory.buffer, nameStart, nameLength));
    if (!/\.csv$/i.test(name) || name.startsWith("__MACOSX/") || !fileKind(name)) continue;
    if ((flags & 1) || ![0, 8].includes(method) || entryOffset + 30 > offset) throw new Error(zipError);
    if (size > budget.remaining || length > maxFileSize) throw new Error("These activity files are large. Import a smaller selection of CSV files.");
    budget.remaining -= size;
    const local = new DataView(await file.slice(entryOffset, entryOffset + 30).arrayBuffer());
    if (local.getUint32(0, true) !== 0x04034b50) throw new Error(zipError);
    const dataOffset = entryOffset + 30 + local.getUint16(26, true) + local.getUint16(28, true);
    if (dataOffset + length > offset || (method === 0 && length !== size)) throw new Error(zipError);
    const compressed = new Uint8Array(await file.slice(dataOffset, dataOffset + length).arrayBuffer());
    result.push({ name, text: decoder.decode(method === 0 ? compressed : await inflate(compressed, size)) });
  }
  return result;
}

export async function readExport(files: File[], year: number) {
  const budget = { remaining: maxFileSize };
  const sources = new Set<Kind>();
  const seen = new Set();
  const events: Activity[] = [];
  let skipped = 0;

  for (const file of files) {
    let inputs: ExportFile[] = [];
    if (/\.zip$/i.test(file.name)) {
      inputs = await readZip(file, budget);
    } else if (/\.csv$/i.test(file.name) && fileKind(file.name)) {
      if (file.size > budget.remaining) throw new Error("These activity files are large. Import a smaller selection of CSV files.");
      budget.remaining -= file.size;
      inputs = [{ name: file.name, text: await file.text() }];
    }

    for (const input of inputs) {
      const kind = fileKind(input.name);
      if (!kind) continue;
      const parsed = parseEvents(input, kind);
      sources.add(parsed.kind);
      skipped += parsed.skipped;
      for (const event of parsed.events) {
        const unique = `${event.kind}:${event.key}`;
        if (seen.has(unique)) continue;
        seen.add(unique);
        if (new Date(event.date).getUTCFullYear() === year) {
          const { key, ...activity } = event;
          events.push(activity);
        }
      }
    }
  }
  if (!sources.size) throw new Error("No supported LinkedIn activity CSVs were found. Try the larger LinkedIn archive or a Connections.csv file.");
  if (!events.length) throw new Error(`No dated activity found for ${year}. Choose another recap year or try a different export.`);
  return summarize(events, sources, year, { skipped });
}

function rank(items: string[]): RankedItem[] {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(item, (counts.get(item) || 0) + 1);
  return [...counts.entries()].sort((first, second) => second[1] - first[1] || first[0].localeCompare(second[0]));
}

function summarize(events: Activity[], sources: Set<Kind>, year: number, { demo = false, skipped = 0 } = {}) {
  const counts: Partial<Record<Kind, number>> = Object.fromEntries([...sources].map((kind) => [kind, 0]));
  const month: number[] = Array(12).fill(0);
  const weekday: number[] = Array(7).fill(0);
  const heat: number[][] = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
  const byDay = new Map<number, number>();
  const companies: string[] = [];
  const reactions: string[] = [];
  let first = events[0];
  for (const item of events) {
    const date = new Date(item.date);
    counts[item.kind] = (counts[item.kind] ?? 0) + 1;
    month[date.getUTCMonth()] += 1;
    weekday[date.getUTCDay()] += 1;
    const dayIndex = Math.floor(item.date / day);
    byDay.set(dayIndex, (byDay.get(dayIndex) ?? 0) + 1);
    if (item.timed) heat[date.getUTCDay()][date.getUTCHours()] += 1;
    if (item.company) companies.push(item.company);
    if (item.reaction) reactions.push(item.reaction);
    if (item.date < first.date) first = item;
  }
  let previous = -Infinity;
  let streak = 0;
  let longest = 0;
  let streakEnd = 0;
  const activeDates = [...byDay.keys()].sort((a, b) => a - b);
  for (const current of activeDates) {
    streak = current === previous + 1 ? streak + 1 : 1;
    if (streak > longest) {
      longest = streak;
      streakEnd = current * day;
    }
    previous = current;
  }
  const leading = [...sources].sort((a, b) => (counts[b] ?? 0) - (counts[a] ?? 0))[0];
  const titles = {
    connections: "The Network Builder", posts: "The Idea Starter",
    messages: "The Conversation Keeper", comments: "The Thought Partner",
    reactions: "The Hype Person", jobs: "The Opportunity Scout",
  };
  return {
    year, demo, skipped, counts, month, weekday, heat, first, longest, total: events.length,
    streakEnd, streakStart: streakEnd - (longest - 1) * day,
    days: activeDates.length, activeDates: activeDates.map((date) => date * day),
    dayCounts: Object.fromEntries(activeDates.map((date) => [date * day, byDay.get(date) ?? 0])),
    companyRank: rank(companies), reactionRank: rank(reactions), title: titles[leading], leading,
    coverage: [...sources].map((kind) => kindNames[kind]),
  };
}

export type Report = ReturnType<typeof summarize>;

export function demoReport() {
  const year = 2026;
  const quantities: Record<Kind, number> = { connections: 148, posts: 34, messages: 112, comments: 96, reactions: 126, jobs: 18 };
  const companies = ["Studio North", "Studio North", "Studio North", "Juniper Labs", "Beacon Works", "Goodform", "Paperstack", "Lumen", "Field Office", "Atlas Co."];
  const reactions = ["LIKE", "LIKE", "PRAISE", "EMPATHY", "INTEREST", "LIKE"];
  const kinds = Object.keys(quantities) as Kind[];
  const events = kinds.flatMap((kind, group) => Array.from({ length: quantities[kind] }, (_, index) => {
    const offset = index < 17 ? 4 + index : 30 + ((index * 29 + group * 17) % 302);
    return { kind, date: Date.UTC(year, 0, 1 + offset, index % 5 === 0 ? 9 + index % 11 : 17 + index % 6),
      timed: kind !== "connections",
      company: kind === "connections" ? companies[index % companies.length] : undefined,
      reaction: kind === "reactions" ? reactions[index % reactions.length] : undefined };
  }));
  return summarize(events, new Set(kinds), year, { demo: true });
}
