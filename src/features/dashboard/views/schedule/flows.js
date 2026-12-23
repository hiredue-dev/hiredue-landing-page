// The desktop SchedulePage's flows.js for the web: each automation's dial look, plus the run-time formatters and orb mapping its parts share.
import { FLOWS as FLOW_RULES } from "../../rules.js";
import linkedinLogo from "./logos/linkedin_logo.svg";
import naukriLogo from "./logos/naukri_logo.png";
import founditLogo from "./logos/foundit_mark.png";
import instahyreLogo from "./logos/instahyre_mark.png";
import monsterLogo from "./logos/monster_mark.png";
import gmailLogo from "./logos/gmail_logo.svg";
import careerPagesLogo from "./logos/career_pages.svg";

// Next's static image import is an object; the desktop's Vite import is the URL itself.
const url = (asset) => asset?.src ?? asset;

// Keyed by the rules' FLOWS key, so labels and orbit order stay in one place.
const LOOKS = {
  linkedin: { logo: linkedinLogo, accent: "var(--hd-x-0a66c2)" },
  // Easy Apply and Job Reach Out both drive LinkedIn, so they wear its mark.
  easyApply: { logo: linkedinLogo, accent: "var(--hd-x-0a66c2)" },
  jobReachOut: { logo: linkedinLogo, accent: "var(--hd-x-0a66c2)" },
  naukri: { logo: naukriLogo, accent: "var(--hd-x-4a6cf7)" },
  foundit: { logo: founditLogo, accent: "var(--hd-x-e5007d)" },
  instahyre: { logo: instahyreLogo, accent: "var(--hd-gray-600)" },
  monster: { logo: monsterLogo, accent: "var(--hd-x-6b3fa0)" },
  jobDiscovery: { logo: careerPagesLogo, accent: "var(--hd-x-0f9d8a)" },
  gmail: { logo: gmailLogo, accent: "var(--hd-x-ea4335)" },
};

export const FLOWS = FLOW_RULES.map((flow) => ({
  ...flow,
  logo: url(LOOKS[flow.key]?.logo),
  accent: LOOKS[flow.key]?.accent ?? "var(--hd-slate-600)",
}));

export const flowByKey = (key) => FLOWS.find((f) => f.key === key) || null;

// A manual "Run now" reports under `${name}Manual`; it is the same automation.
export const flowOfTask = (automationTask) => flowByKey(String(automationTask || "").replace(/Manual$/, ""));

export function formatWhen(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return String(value);
  }
}

/** How long the live run has been going; the heartbeat carries no paused time, so this is wall clock. */
export function runElapsedMs(run, now) {
  const start = Date.parse(run?.startedAt || "");
  if (!Number.isFinite(start)) return NaN;
  return now - start;
}

/** "2m 30s" for a running elapsed timer. */
export function formatElapsed(ms) {
  if (!Number.isFinite(ms) || ms < 0) return "0s";
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

// The moment between a run starting and its first checkpoint landing.
export const DEFAULT_ACTIVITY_LABEL = "Starting up";

/** Which ThinkingOrb animation matches what the agent is doing; only the library's six states are valid, and "working" is never shown. */
export function orbStateForStage(activityLabel, isRunning) {
  if (!isRunning) return "listening";

  const text = (activityLabel || "").toLowerCase();
  if (text.includes("scan") || text.includes("search") || text.includes("collect")) return "searching";
  if (text.includes("messag") || text.includes("email") || text.includes("connect") || text.includes("reach"))
    return "composing";
  if (text.includes("apply") || text.includes("applic") || text.includes("optimis") || text.includes("optimiz"))
    return "shaping";
  if (text.includes("check") || text.includes("monitor") || text.includes("repl") || text.includes("relevan"))
    return "solving";

  return "shaping";
}
