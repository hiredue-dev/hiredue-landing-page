// The Outreach page's card shape (desktop OutreachPage/helper.js mapOutreach), built from a card groupOutreachByJob made from the web's rows.
import { OUTREACH_SOURCE_LABELS, capitalize } from "../../rules.js";

// The job_outreach lifecycle, in the badge colours the Job Posts page uses for the equivalent post statuses.
const STATUS_COLORS = {
  selected: { bg: "var(--hd-slate-200)", color: "var(--hd-slate-600)" },
  "message drafted": { bg: "var(--hd-slate-200)", color: "var(--hd-slate-600)" },
  "already connected": { bg: "var(--hd-green-100)", color: "var(--hd-green-600)" },
  "connection pending": { bg: "var(--hd-amber-100)", color: "var(--hd-amber-600)" },
  connected: { bg: "var(--hd-green-100)", color: "var(--hd-green-600)" },
  "message sent": { bg: "var(--hd-blue-100)", color: "var(--hd-blue-600)" },
  responded: { bg: "var(--hd-green-100)", color: "var(--hd-green-600)" },
  "no target": { bg: "var(--hd-slate-100)", color: "var(--hd-slate-500)" },
  failed: { bg: "var(--hd-red-100)", color: "var(--hd-red-600)" },
};

const relativeDay = (value) => {
  if (!value) return "Recently";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently";
  const days = Math.max(0, Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24)));
  return days === 0 ? "Today" : `${days}d ago`;
};

const personOf = (row) =>
  row.profileUrl || row.name
    ? {
        name: row.name || "Unknown",
        headline: row.headline || "",
        profileUrl: row.profileUrl || null,
        imageUrl: row.imageUrl || null,
        degree: row.degree || null,
        isJobPoster: !!row.isJobPoster,
        source: OUTREACH_SOURCE_LABELS[row.sourceSection] || null,
        group: row.sourceGroup || null,
      }
    : null;

/** One outreach card: the job on one side, the best-match person and their status on the other, everyone else behind "Show more people". */
export function mapOutreach(card) {
  const job = card.job || {};
  const sColor = STATUS_COLORS[card.status] || { bg: "var(--hd-slate-100)", color: "var(--hd-slate-500)" };
  return {
    ...card,
    role: job.jobTitle || "Job role",
    company: job.hiringCompany || "Unknown company",
    location: job.location || "Not specified",
    jobLink: job.jobLink || null,
    compensation: job.compensation || null,
    // An unscored job has no match; showing 0% would read as "irrelevant".
    relevanceScore: job.matchPercentage ?? null,
    imageUrl: job.imageUrl || null,
    createdAtRelative: relativeDay(card.createdAt),
    person: personOf(card),
    otherPeople: (card.otherPeople || []).map(personOf).filter(Boolean),
    statusLabel: capitalize(card.status),
    statusColor: sColor.color,
    statusBg: sColor.bg,
  };
}
