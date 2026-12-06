import type { Kind, Report } from "./archive";

export const number = new Intl.NumberFormat("en-GB");
export const shortDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
export const dayName = new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: "UTC" });
export const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const longWeekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const dayMs = 86_400_000;

export const activityLabels: Record<Kind, string> = {
  connections: "New connections",
  posts: "Posts shared",
  messages: "Messages exchanged",
  comments: "Comments left",
  reactions: "Reactions given",
  jobs: "Job applications",
};

const firstEvent: Record<Kind, string> = {
  connections: "a new connection", posts: "a post", messages: "a message",
  comments: "a comment", reactions: "a reaction", jobs: "an application",
};

export const reactionNames: Record<string, string> = {
  LIKE: "Like", PRAISE: "Celebrate", APPRECIATION: "Support", EMPATHY: "Love",
  INTEREST: "Insightful", CURIOSITY: "Curious", ENTERTAINMENT: "Funny",
};

const personas: Record<Kind, string> = {
  connections: "You made a habit of meeting people. Every new connection gave your next idea somewhere to go.",
  posts: "You put your ideas out in the open. Sharing was how you got conversations started.",
  messages: "You kept in touch. The quiet conversations mattered as much as the public ones.",
  comments: "You made time to respond. A good reply can keep an idea moving.",
  reactions: "You noticed the people around you and gave their work a little lift.",
  jobs: "You kept an eye on what might come next and made time to pursue it.",
};

export const film = [
  { id: "first", name: "The beginning", tone: "paper", cut: "turn", duration: 8600 },
  { id: "days", name: "The days you showed up", tone: "clay", cut: "rise", duration: 9800 },
  { id: "posts", name: "Your posting era", tone: "ink", cut: "focus", duration: 9000 },
  { id: "connections", name: "A wider network", tone: "peach", cut: "turn", duration: 9800 },
  { id: "rhythm", name: "Your LinkedIn rhythm", tone: "dusk", cut: "rise", duration: 11000 },
  { id: "messages", name: "The conversation", tone: "rose", cut: "turn", duration: 9000 },
  { id: "reactions", name: "Your signature reaction", tone: "paper", cut: "rise", duration: 9800 },
  { id: "network", name: "Your network map", tone: "ink", cut: "focus", duration: 12000 },
  { id: "mix", name: "Your activity mix", tone: "ochre", cut: "turn", duration: 11000 },
  { id: "streak", name: "Your longest streak", tone: "sage", cut: "rise", duration: 11000 },
  { id: "comments", name: "Below the fold", tone: "peach", cut: "turn", duration: 9000 },
  { id: "personality", name: "Your LinkedIn personality", tone: "dusk", cut: "focus", duration: 10000 },
  { id: "receipt", name: "Your year in numbers", tone: "forest", cut: "rise", duration: 10500 },
  { id: "sentence", name: "Your year in one sentence", tone: "ink", cut: "focus", duration: 11500 },
  { id: "card", name: "Your Wrapped card", tone: "espresso", cut: "turn", duration: 0 },
] as const;

export type Slide = (typeof film)[number];
export type SlideId = Slide["id"];

export function getStoryDetails(report: Report) {
  const hours = Array.from({ length: 24 }, (_, i) => report.heat.reduce((count, day) => count + day[i], 0));
  const busiestHour = hours.indexOf(Math.max(...hours));
  const peakWeekdayCount = Math.max(...report.weekday);
  const busiestDays = report.weekday.flatMap((count, index) => count === peakWeekdayCount ? [index] : []);
  const timedTotal = hours.reduce((count, hour) => count + hour, 0);
  const busiestMonth = report.month.indexOf(Math.max(...report.month));
  const rankedKinds = (Object.keys(activityLabels) as Kind[])
    .filter((kind) => report.counts[kind] !== undefined)
    .map((kind) => ({ kind, name: activityLabels[kind], count: report.counts[kind] ?? 0 }))
    .sort((first, second) => second.count - first.count);
  const peakHour = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "UTC" })
    .format(Date.UTC(report.year, 0, 1, busiestHour));
  const openingMove = firstEvent[report.first.kind];
  const ending = `You made ${number.format(report.total)} moves across ${number.format(report.days)} ${report.days === 1 ? "day" : "days"}. It started with ${openingMove}, and every time you showed up, your year took shape.`;
  return { hours, busiestHour, busiestDays, peakWeekdayCount, timedTotal, busiestMonth, rankedKinds, peakHour, openingMove, ending, persona: personas[report.leading] };
}

export type StoryDetails = ReturnType<typeof getStoryDetails>;
