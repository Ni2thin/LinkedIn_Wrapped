import type { Report } from "./archive";
import { activityLabels, film } from "./slides";

export const profileStatKeys = ["connections", "posts", "comments", "reactions"] as const;

export type ProfileRecap = {
  year: number;
  profile: { url: string; handle: string };
  name: string;
  highlight: string;
  stats: { label: string; value: number }[];
};

export type Recap = Report | ProfileRecap;

export function isProfileRecap(recap: Recap): recap is ProfileRecap {
  return "profile" in recap;
}

function parseProfileUrl(input: string) {
  const normalized = input.trim();
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(normalized) ? normalized : `https://${normalized}`);
    const match = url.pathname.match(/^\/in\/([^/]+)\/?$/);
    if (!match || !/^https?:$/.test(url.protocol) || !/^(?:(?:www|[a-z]{2})\.)?linkedin\.com$/i.test(url.hostname) || url.username || url.password || url.port) {
      return null;
    }
    const handle = decodeURIComponent(match[1]);
    if (!/^[\p{L}\p{N}][\p{L}\p{M}\p{N}._-]{0,99}$/u.test(handle) || handle === "." || handle === "..") return null;
    return { url: `https://www.linkedin.com/in/${encodeURIComponent(handle)}/`, handle };
  } catch {
    return null;
  }
}

export function readProfileRecap(input: FormData): ProfileRecap {
  const profile = parseProfileUrl(String(input.get("profile") ?? ""));
  if (!profile) throw new Error("Enter a LinkedIn member profile link, such as linkedin.com/in/your-name.");
  const year = Number(input.get("year"));
  if (!Number.isInteger(year) || year < 2003 || year > 2026) throw new Error("Choose a recap year.");

  const stats = profileStatKeys.flatMap((key) => {
    const entry = String(input.get(key) ?? "").trim();
    if (!entry) return [];
    const value = Number(entry.replaceAll(",", ""));
    if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(entry) || !Number.isSafeInteger(value) || value > 999_999_999) {
      throw new Error(`Enter a whole number for ${activityLabels[key].toLowerCase()}, or leave it blank.`);
    }
    return [{ label: activityLabels[key], value }];
  });
  const highlight = String(input.get("highlight") ?? "").trim().slice(0, 180);
  if (!highlight && !stats.length) throw new Error("Add one highlight or one annual total to make your recap.");
  const name = String(input.get("name") ?? "").trim().slice(0, 72);
  return { year, profile, name, highlight, stats };
}

const profileIntro = { id: "profile-intro", name: "Your profile", tone: "paper", cut: "turn", duration: 9500 } as const;
const profileHighlight = { id: "profile-highlight", name: "Your year highlight", tone: "ink", cut: "focus", duration: 14000 } as const;
const profileNumbers = { id: "profile-numbers", name: "Your year in numbers", tone: "clay", cut: "rise", duration: 13000 } as const;

export function profileChapters(recap: ProfileRecap) {
  return [
    profileIntro,
    ...(recap.highlight ? [profileHighlight] : []),
    ...(recap.stats.length ? [profileNumbers] : []),
    film[film.length - 1],
  ];
}
