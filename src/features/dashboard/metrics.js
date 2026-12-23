// The Dashboard's four cards and activity chart, assembled exactly as the desktop app's useDashboardMetrics does, so the web shows the same numbers.
// Inputs are /me/dashboard (post counts, Easy Apply and Job Reach Out stats) and /me/jobs (portal rows with `actionTaken` already decided by the backend).

export const PERIODS = [
  { value: "daily", label: "Last 30 days" },
  { value: "monthly", label: "Last 12 months" },
];

// The chart's series in the desktop's order (CHART_CONFIG), so each keeps its colour slot.
export const SERIES = [
  { key: "relevantJobs", label: "Relevant jobs" },
  { key: "easyApplied", label: "Easy Apply" },
  { key: "naukriApplied", label: "Naukri" },
  { key: "founditApplied", label: "Foundit" },
  { key: "instahyreApplied", label: "Instahyre" },
  { key: "careerPagesApplied", label: "Career Pages" },
];

// The desktop's dashboard counts these portals; Monster is fetched there but left out of every card, and the web keeps that.
const PORTALS = [
  { key: "naukri", platformName: "naukri", label: "Naukri" },
  { key: "foundit", platformName: "foundit", label: "Foundit" },
  { key: "instahyre", platformName: "instahyre", label: "Instahyre" },
  { key: "careerPages", platformName: "ats-discovery", label: "Career Pages" },
];

export function relativeTime(value, now = Date.now()) {
  if (!value) return "Just now";
  const then = new Date(value);
  if (Number.isNaN(then.getTime())) return "Just now";
  const days = Math.floor((now - then.getTime()) / 86400000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days}d ago`;
  if (days < 365) {
    const months = Math.floor(days / 30);
    return months === 1 ? "1mo ago" : `${months}mo ago`;
  }
  const years = Math.floor(days / 365);
  return years === 1 ? "1y ago" : `${years}y ago`;
}

// The desktop buckets by the stored UTC timestamp, so the web does too: evening activity must not land a day off from the post series.
const utcDayKey = (value) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
};
const utcMonthKey = (value) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : `${d.toISOString().slice(0, 7)}-01`;
};

/** The x-axis, generated rather than inferred so days with no activity still appear; windows match the backend's SQL. */
export function buildAxis(period, now = new Date()) {
  const out = [];
  if (period === "monthly") {
    for (let i = 11; i >= 0; i -= 1) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      const key = `${d.toISOString().slice(0, 7)}-01`;
      out.push({ key, label: d.toLocaleString("en", { month: "short", timeZone: "UTC" }) });
    }
    return out;
  }
  for (let i = 29; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
    out.push({ key: d.toISOString().slice(0, 10), label: d.toLocaleString("en", { day: "numeric", month: "short", timeZone: "UTC" }) });
  }
  return out;
}

const byNewest = (a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0);

const postToItem = (post, source) => ({
  ...post,
  kind: "post",
  source,
  title: post.jobTitle || "Untitled",
  subtitle: post.hiringCompany || post.author?.name || "",
  time: relativeTime(post.postDate || post.updatedAt || post.createdAt),
});

const jobToItem = (job, source) => ({
  ...job,
  source,
  title: job.jobTitle || "Untitled job",
  subtitle: job.hiringCompany || "",
  time: relativeTime(job.updatedAt || job.createdAt),
});

function portalRows(jobs) {
  return Object.fromEntries(PORTALS.map((p) => [p.key, jobs?.externalJobs?.[p.platformName] || []]));
}

/** The four stat cards, each with its per-source breakdown and newest items. */
export function buildCards(dashboard, jobs) {
  const counts = dashboard?.posts?.counts || {};
  const recentPosts = dashboard?.posts?.recent || {};
  const count = (key) => counts[key] || 0;
  const recents = (key, source) => (recentPosts[key] || []).map((p) => postToItem(p, source));
  const easyApply = dashboard?.easyApply || {};
  const reachOut = dashboard?.jobReachOut || {};
  const portals = portalRows(jobs);
  const relevantOf = (rows) => rows.filter((j) => j.isRelevant && j.actionTaken);
  const appliedOf = (rows) => rows.filter((j) => j.hasAppliedOnEasyApply);

  // Easy Apply and Job Reach Out write into the same jobs table, so Easy Apply's totals already include Job Reach Out; it is only split out here.
  const reachOutScanned = reachOut.jobsAnalysed || 0;
  const reachOutRelevant = reachOut.relevantJobs || 0;

  const scanned = {
    total: count("posts_analyzed") + (easyApply.total || 0) + PORTALS.reduce((n, p) => n + portals[p.key].length, 0),
    breakdown: [
      { key: "linkedin", label: "LinkedIn posts", value: count("posts_analyzed") },
      { key: "easyApply", label: "Easy Apply", value: Math.max(0, (easyApply.total || 0) - reachOutScanned) },
      { key: "jobReachOut", label: "Job Reach Out", value: reachOutScanned },
      ...PORTALS.map((p) => ({ key: p.key, label: p.label, value: portals[p.key].length })),
    ],
    recent: [
      ...recents("posts_analyzed", "linkedin"),
      ...(easyApply.recent || []).map((j) => jobToItem(j, "easyApply")),
      ...PORTALS.flatMap((p) => portals[p.key].slice(0, 5).map((j) => jobToItem(j, p.key))),
    ].sort(byNewest),
  };

  const relevant = {
    total: count("relevant_jobs") + (easyApply.relevant || 0) + PORTALS.reduce((n, p) => n + relevantOf(portals[p.key]).length, 0),
    breakdown: [
      { key: "linkedin", label: "LinkedIn posts", value: count("relevant_jobs") },
      { key: "easyApply", label: "Easy Apply", value: Math.max(0, (easyApply.relevant || 0) - reachOutRelevant) },
      { key: "jobReachOut", label: "Job Reach Out", value: reachOutRelevant },
      ...PORTALS.map((p) => ({ key: p.key, label: p.label, value: relevantOf(portals[p.key]).length })),
    ],
    recent: [
      ...recents("relevant_jobs", "linkedin"),
      ...PORTALS.flatMap((p) => relevantOf(portals[p.key]).slice(0, 5).map((j) => jobToItem(j, p.key))),
    ].sort(byNewest),
  };

  const reachOutConnections = reachOut.connectionsSent || 0;
  const reachOutMessages = reachOut.messagesSent || 0;
  const outreach = {
    total: count("connections_sent") + count("messages_sent") + count("emails_sent") + reachOutConnections + reachOutMessages,
    breakdown: [
      { key: "connections", label: "Connections", value: count("connections_sent") + reachOutConnections },
      { key: "messages", label: "Messages", value: count("messages_sent") + reachOutMessages },
      { key: "emails", label: "Emails", value: count("emails_sent") },
    ],
    recent: [
      ...recents("connections_sent", "connections"),
      ...recents("messages_sent", "messages"),
      ...recents("emails_sent", "emails"),
    ].sort(byNewest),
  };

  const applications = {
    total: (easyApply.count || 0) + PORTALS.reduce((n, p) => n + appliedOf(portals[p.key]).length, 0),
    breakdown: [
      { key: "easyApply", label: "LinkedIn Easy Apply", value: easyApply.count || 0 },
      ...PORTALS.map((p) => ({ key: p.key, label: p.label, value: appliedOf(portals[p.key]).length })),
    ],
    // The portal lists arrive in scrape order, not apply order, so each is sorted before it is cut.
    recent: [
      ...(easyApply.recent || []).map((j) => jobToItem(j, "easyApply")),
      ...PORTALS.flatMap((p) => [...appliedOf(portals[p.key])].sort(byNewest).slice(0, 5).map((j) => jobToItem(j, p.key))),
    ].sort(byNewest),
  };

  return { scanned, relevant, outreach, applications };
}

/** One row per day or month on the axis, each series counted the way the desktop counts it. */
export function buildGraph(dashboard, jobs, period, now = new Date()) {
  const rows = buildAxis(period, now).map(({ key, label }) => ({
    key,
    label,
    ...Object.fromEntries(SERIES.map((s) => [s.key, 0])),
  }));
  if (!dashboard) return rows;
  const byKey = new Map(rows.map((r) => [r.key, r]));
  const bucket = period === "monthly" ? utcMonthKey : utcDayKey;
  const add = (value, field) => {
    const row = byKey.get(bucket(value));
    if (row) row[field] += 1;
  };

  const postSeries = (period === "monthly" ? dashboard.posts?.relevantByMonth : dashboard.posts?.relevantByDay) || {};
  for (const [key, n] of Object.entries(postSeries)) {
    const row = byKey.get(key);
    if (row) row.relevantJobs += Number(n) || 0;
  }

  // Relevant jobs are counted when found; applications when the apply went through, which is when the row was last written.
  const portals = portalRows(jobs);
  (dashboard.easyApply?.relevantDates || []).forEach((d) => add(d, "relevantJobs"));
  PORTALS.forEach((p) => portals[p.key].filter((j) => j.isRelevant && j.actionTaken).forEach((j) => add(j.createdAt, "relevantJobs")));
  (dashboard.easyAppliedDates || []).forEach((d) => add(d, "easyApplied"));
  PORTALS.forEach((p) => portals[p.key].filter((j) => j.hasAppliedOnEasyApply).forEach((j) => add(j.updatedAt || j.createdAt, `${p.key}Applied`)));
  return rows;
}
