// Shapes a web post row into what the desktop's LinkedIn Posts JobCard reads (desktop ApplicationPage/helper.js mapPost).
import { POST_STATUS_TONES, normalizeJobType } from "../../rules.js";

// The desktop's STATUS_COLORS, keyed by the tone rules.js gives each status so the two can't drift apart.
const TONE_COLORS = {
  neutral: { bg: "var(--hd-slate-200)", color: "var(--hd-slate-600)" },
  amber: { bg: "var(--hd-amber-100)", color: "var(--hd-amber-600)" },
  blue: { bg: "var(--hd-blue-100)", color: "var(--hd-blue-600)" },
  green: { bg: "var(--hd-green-100)", color: "var(--hd-green-600)" },
  red: { bg: "var(--hd-red-100)", color: "var(--hd-red-600)" },
};
const UNKNOWN_STATUS = { bg: "var(--hd-slate-100)", color: "var(--hd-slate-500)" };

export const mapPost = (post) => {
  const sColor = TONE_COLORS[POST_STATUS_TONES[post.status]] || UNKNOWN_STATUS;

  let appliedStr = "Recently";
  if (post.createdAt) {
    const createdDate = new Date(post.createdAt);
    if (!isNaN(createdDate.getTime())) {
      const days = Math.max(0, Math.floor((Date.now() - createdDate.getTime()) / (1000 * 60 * 60 * 24)));
      appliedStr = days === 0 ? "Today" : `${days}d ago`;
    }
  }

  return {
    ...post,
    company: post.hiringCompany || post.author?.name || "Unknown Company",
    role: post.jobTitle || "Job Role",
    status: post.status ? post.status.charAt(0).toUpperCase() + post.status.slice(1) : "Unknown",
    appliedAt: appliedStr,
    imageUrl: post.imageUrl || null,
    author: post.author
      ? {
          name: post.author.name || "Unknown author",
          company: post.author.currentCompany || "",
          profileUrl: post.author.profileUrl || null,
          connectionStatus: (post.author.connectionStatus || "").toLowerCase(),
        }
      : null,
    location: post.jobLocation || "Not specified",
    statusColor: sColor.color,
    statusBg: sColor.bg,
    jobType: normalizeJobType(post.jobType),
  };
};
