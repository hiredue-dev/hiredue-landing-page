// The Jobs page's card shape (desktop JobsPage/helper.js mapEasyApplyJob/mapExternalJob), built from the web's job rows, whose status the backend already derived.

// Desktop utils/jobStatus.js STATUS_COLORS.
const STATUS_COLORS = {
  Applied: { bg: "var(--hd-green-100)", color: "var(--hd-green-600)" },
  Submitted: { bg: "var(--hd-emerald-100)", color: "var(--hd-emerald-700)" },
  Pending: { bg: "var(--hd-slate-200)", color: "var(--hd-slate-600)" },
  "Not Applied": { bg: "var(--hd-red-100)", color: "var(--hd-red-600)" },
  External: { bg: "var(--hd-blue-50)", color: "var(--hd-blue-600)" },
  Unsupported: { bg: "var(--hd-purple-100)", color: "var(--hd-violet-600)" },
};

function formatRelative(dateStr) {
  if (!dateStr) return "Recently";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "Recently";
  const days = Math.max(0, Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24)));
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return `${days}d ago`;
}

/** One jobs or external_jobs row as the Jobs page card reads it. */
export function mapJob(job) {
  const statusColor = STATUS_COLORS[job.status] || STATUS_COLORS.Pending;
  const hasScore = job.matchPercentage !== null && job.matchPercentage !== undefined;
  return {
    ...job,
    role: job.jobTitle || "Untitled Job",
    company: job.hiringCompany || "Unknown Company",
    location: job.location || "Not specified",
    imageUrl: job.imageUrl || null,
    appliedAt: formatRelative(job.updatedAt || job.createdAt),
    statusBg: statusColor.bg,
    statusColor: statusColor.color,
    hasRelevance: hasScore,
    isRelevant: job.isRelevant === null || job.isRelevant === undefined ? null : !!job.isRelevant,
    matchPercentage: hasScore ? Number(job.matchPercentage) : null,
  };
}

// The desktop sorts each platform's list by last activity.
export const byNewest = (a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0);
