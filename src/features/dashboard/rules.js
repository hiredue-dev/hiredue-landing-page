// What each web dashboard page lists and how it groups rows, ported from the desktop pages so the web shows the same thing.
// Each rule names the desktop code it mirrors; change them together.

/* ---------------------------------------------------------------- */
/*  Status tones: the desktop's badge colours, by meaning             */
/* ---------------------------------------------------------------- */

// Desktop ApplicationPage/helper.js STATUS_COLORS.
export const POST_STATUS_TONES = {
  "newly added": "neutral",
  "connection pending": "amber",
  "message sent": "blue",
  applied: "blue",
  responded: "green",
  interview: "green",
  discarded: "red",
};

// Desktop OutreachPage/helper.js STATUS_COLORS.
export const OUTREACH_STATUS_TONES = {
  selected: "neutral",
  "message drafted": "neutral",
  "already connected": "green",
  "connection pending": "amber",
  connected: "green",
  "message sent": "blue",
  responded: "green",
  "no target": "neutral",
  failed: "red",
};

// Desktop utils/jobStatus.js STATUS_COLORS.
export const JOB_STATUS_TONES = {
  Applied: "green",
  Submitted: "green",
  Pending: "neutral",
  "Not Applied": "red",
  External: "blue",
  Unsupported: "violet",
};

export const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "Unknown");

/* ---------------------------------------------------------------- */
/*  LinkedIn posts (desktop ApplicationPage)                          */
/* ---------------------------------------------------------------- */

export const POST_STATUS_FILTERS = ["All", "Newly added", "Pending", "Message sent", "Responded"];
export const JOB_TYPE_FILTERS = ["All", "Full-time", "Contract", "Intern"];
export const DATE_FILTERS = [
  { label: "All", days: null },
  { label: "Last 24h", days: 1 },
  { label: "Last 7 days", days: 7 },
  { label: "Last 30 days", days: 30 },
  { label: "Last 90 days", days: 90 },
];

export function normalizeJobType(raw) {
  if (!raw) return "Full-time";
  const v = raw.toLowerCase().trim();
  if (v === "intern" || v === "internship") return "Intern";
  if (v === "fulltime" || v === "full-time" || v === "full time") return "Full-time";
  if (v === "contract" || v === "contractual") return "Contract";
  return raw;
}

const daysSince = (value, now) => Math.max(0, Math.floor((now - new Date(value).getTime()) / 86400000));

/** The LinkedIn Posts list: relevant posts, filtered like the desktop page ("Pending" is a pending connection), newest first. */
export function filterPosts(posts, { query = "", status = "All", jobType = "All", date = "All" } = {}, now = Date.now()) {
  const q = query.trim().toLowerCase();
  const window = DATE_FILTERS.find((d) => d.label === date)?.days ?? null;
  return posts
    .filter((p) => p.isRelevant)
    .filter((p) => {
      const company = p.hiringCompany || p.author?.name || "";
      const matchesSearch = !q || [p.jobTitle, company, p.jobLocation].some((v) => (v || "").toLowerCase().includes(q));
      const normalized = p.status === "connection pending" ? "pending" : (p.status || "").toLowerCase();
      const matchesStatus = status === "All" || normalized === status.toLowerCase();
      const matchesType = jobType === "All" || normalizeJobType(p.jobType) === jobType;
      const matchesDate = window === null || (p.createdAt && daysSince(p.createdAt, now) <= window);
      return matchesSearch && matchesStatus && matchesType && matchesDate;
    })
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
}

/* ---------------------------------------------------------------- */
/*  Outreach (desktop OutreachPage + jobOutreach.service)             */
/* ---------------------------------------------------------------- */

export const OUTREACH_SOURCE_LABELS = {
  hiring_team: "Hiring team",
  reach_out_inline: "In your network",
  reach_out_modal: "In your network",
};

export const OUTREACH_STATUS_FILTERS = ["All", "Message drafted", "Connection pending", "Connected", "Message sent", "Responded"];
export const OUTREACH_SOURCE_FILTERS = ["All", "Hiring team", "In your network"];

// The order the scraper works through, so "more people" lists the likeliest first.
const candidateRank = (row) => {
  if (row.isJobPoster || row.sourceSection === "hiring_team") return 0;
  if (row.sourceSection === "reach_out_inline") return 1;
  if (row.sourceSection === "reach_out_modal") return 2;
  return 3;
};

const hasPerson = (row) => Boolean(row.profileUrl || row.name);

/** One card per job: the best match up front, everyone else behind it. A job with no best match is something the user cannot act on, so it has no card. */
export function groupOutreachByJob(rows) {
  const byJob = new Map();
  for (const row of rows) {
    const key = row.jobId || row.job?.id || row.id;
    if (!byJob.has(key)) byJob.set(key, []);
    byJob.get(key).push(row);
  }
  const cards = [];
  for (const jobRows of byJob.values()) {
    const best = jobRows.find((r) => r.isBestMatch) || null;
    if (!best || !hasPerson(best)) continue;
    const otherPeople = jobRows
      .filter((r) => r !== best && hasPerson(r))
      .sort((a, b) => candidateRank(a) - candidateRank(b));
    cards.push({ ...best, otherPeople });
  }
  return cards;
}

export function filterOutreach(cards, { query = "", status = "All", source = "All", date = "All" } = {}, now = Date.now()) {
  const q = query.trim().toLowerCase();
  const window = DATE_FILTERS.find((d) => d.label === date)?.days ?? null;
  return cards.filter((c) => {
    const matchesSearch = !q || [c.job?.jobTitle, c.job?.hiringCompany, c.job?.location, c.name].some((v) => (v || "").toLowerCase().includes(q));
    const matchesStatus = status === "All" || (c.status || "").toLowerCase() === status.toLowerCase();
    const matchesSource = source === "All" || OUTREACH_SOURCE_LABELS[c.sourceSection] === source;
    const matchesDate = window === null || (c.createdAt && daysSince(c.createdAt, now) <= window);
    return matchesSearch && matchesStatus && matchesSource && matchesDate;
  });
}

/** The Outreach page's tiles, counted like the desktop's getOutreachStats from the rows the page holds. */
export function outreachStats(rows) {
  return {
    connectionsSent: rows.filter((r) => r.connectionSentAt).length,
    messagesSent: rows.filter((r) => r.messageSentAt).length,
  };
}

/* ---------------------------------------------------------------- */
/*  Messaging (desktop MessagingPanel + reviewStatusOf)               */
/* ---------------------------------------------------------------- */

export const MESSAGE_GROUPS = ["Message Scheduled", "Message Sent", "Not Scheduled"];

const SENT_OUTREACH = new Set(["message sent", "responded"]);
// Only rows the desktop's monitor still checks can be sent (jobOutreach.service PENDING_STATUSES).
const PENDING_OUTREACH = ["connection pending", "already connected", "connected"];
// What the monitor writes when it holds a message back on purpose; such a row is never offered again.
const HELD_BACK_PREFIX = "message not sent";

/** Which messaging group a Job Reach Out row belongs to, or null when it is not a message the user could act on. */
export function reviewGroupOf(row) {
  if (!row?.isBestMatch || !String(row.messageBody ?? "").trim()) return null;
  if (SENT_OUTREACH.has(row.status)) return "Message Sent";
  if (!PENDING_OUTREACH.includes(row.status)) return null;
  if (row.shouldSendMessage) return "Message Scheduled";
  if (String(row.lastError ?? "").startsWith(HELD_BACK_PREFIX)) return null;
  return "Not Scheduled";
}

/** LinkedIn messages: post drafts and sends, plus Job Reach Out messages, each with its group. */
export function linkedinMessages(posts, outreachRows) {
  const drafts = posts.filter((p) => p.status === "newly added" || p.status === "connection pending");
  const fromPosts = [
    ...drafts.filter((p) => p.shouldSendLinkedinMessage).map((p) => ({ ...p, group: "Message Scheduled" })),
    ...drafts.filter((p) => !p.shouldSendLinkedinMessage && p.isRelevant).map((p) => ({ ...p, group: "Not Scheduled" })),
    ...posts.filter((p) => p.status === "message sent" || p.status === "responded").map((p) => ({ ...p, group: "Message Sent" })),
  ].map((p) => ({
    id: p.id,
    kind: "post",
    group: p.group,
    name: p.author?.name || "Unknown",
    company: p.hiringCompany || p.author?.currentCompany || "Unknown",
    location: p.jobLocation || "",
    body: p.linkedinMessageBody || "",
    createdAt: p.createdAt,
  }));
  const fromOutreach = outreachRows
    .map((r) => ({ row: r, group: reviewGroupOf(r) }))
    .filter((x) => x.group)
    .map(({ row, group }) => ({
      id: row.id,
      kind: "job",
      jobId: row.jobId,
      group,
      name: row.name || "Recruiter",
      company: row.job?.hiringCompany || row.currentCompany || "Unknown",
      location: row.job?.location || "",
      body: row.messageBody,
      createdAt: row.createdAt,
    }));
  return [...fromPosts, ...fromOutreach];
}

/** Recruiter emails: only posts with an address, since the Gmail flow never sends without one; discarded posts are left out. */
export function emailMessages(posts) {
  const sendable = posts.filter((p) => p.status !== "discarded" && p.mentionedEmail);
  return [
    ...sendable.filter((p) => p.shouldEmailRecruiter && !p.isEmailSent).map((p) => ({ ...p, group: "Message Scheduled" })),
    ...sendable.filter((p) => !p.shouldEmailRecruiter && !p.isEmailSent && p.isRelevant).map((p) => ({ ...p, group: "Not Scheduled" })),
    ...posts.filter((p) => p.isEmailSent).map((p) => ({ ...p, group: "Message Sent" })),
  ].map((p) => ({
    id: p.id,
    kind: "post",
    group: p.group,
    name: p.author?.name || "Unknown",
    company: p.hiringCompany || p.author?.currentCompany || "Unknown",
    location: p.jobLocation || "",
    to: p.mentionedEmail || "",
    subject: p.emailMessageSubject || "",
    body: p.emailMessageBody || "",
    createdAt: p.createdAt,
  }));
}

/* ---------------------------------------------------------------- */
/*  Pipeline (desktop AtsPage STATUS_CONFIG)                          */
/* ---------------------------------------------------------------- */

export const PIPELINE_COLUMNS = [
  { key: "relevant", title: "Relevant Job Posts" },
  { key: "connection", title: "Connection Sent" },
  { key: "message", title: "Message/Mail sent" },
  { key: "applied", title: "Jobs Applied" },
  { key: "interview", title: "Interview Scheduled" },
];

// The desktop board merges this many applied Easy Apply jobs into its first page.
const PIPELINE_APPLIED_JOBS = 100;

const postCard = (p) => ({ id: p.id, kind: "post", title: p.jobTitle || "Job role", company: p.hiringCompany || p.author?.name || "Unknown", location: p.jobLocation || "", match: p.relevanceScore ?? null, date: p.createdAt });
const jobCard = (j) => ({ id: j.id, kind: j.kind, title: j.jobTitle || "Job role", company: j.hiringCompany || "Unknown", location: j.location || "", match: j.matchPercentage ?? null, date: j.updatedAt || j.createdAt });

export function pipelineColumns(posts, jobs) {
  const newest = (a, b) => new Date(b.date || 0) - new Date(a.date || 0);
  const message = new Map();
  posts.filter((p) => p.status === "message sent" || p.isEmailSent).forEach((p) => message.set(p.id, postCard(p)));
  const appliedJobs = (jobs?.jobs || []).filter((j) => j.hasAppliedOnEasyApply).slice(0, PIPELINE_APPLIED_JOBS);
  const appliedExternal = Object.values(jobs?.externalJobs || {}).flat().filter((j) => j.hasAppliedOnEasyApply);
  return {
    relevant: posts.filter((p) => p.isRelevant).map(postCard).sort(newest),
    connection: posts.filter((p) => p.status === "connection pending").map(postCard).sort(newest),
    message: [...message.values()].sort(newest),
    applied: [...posts.filter((p) => p.status === "applied").map(postCard), ...appliedJobs.map(jobCard), ...appliedExternal.map(jobCard)].sort(newest),
    interview: posts.filter((p) => p.status === "interview").map(postCard).sort(newest),
  };
}

/* ---------------------------------------------------------------- */
/*  Jobs (desktop JobsPage)                                           */
/* ---------------------------------------------------------------- */

// `platformName` is what the desktop writes to external_jobs; LinkedIn's rows live in the jobs table. `credential` is the connector the Jobs page checks.
export const JOB_PLATFORMS = [
  { key: "linkedin", label: "LinkedIn Easy Apply", short: "LinkedIn", credential: "linkedin" },
  { key: "naukri", label: "Naukri", short: "Naukri", platformName: "naukri", credential: "naukri" },
  { key: "foundit", label: "Foundit", short: "Foundit", platformName: "foundit", credential: "foundit" },
  { key: "instahyre", label: "Instahyre", short: "Instahyre", platformName: "instahyre", credential: "instahyre" },
  { key: "monster", label: "Monster", short: "Monster", platformName: "monster", credential: "monster" },
  { key: "careerPages", label: "Career Pages", short: "Career Pages", platformName: "ats-discovery" },
];

export const JOB_STATUS_FILTERS = ["All", "Applied", "Pending", "Not Applied"];
const APPLIED_STATUSES = new Set(["Applied", "Submitted"]);

export function jobsForPlatform(jobs, platformKey) {
  const platform = JOB_PLATFORMS.find((p) => p.key === platformKey);
  if (!platform) return [];
  return platform.platformName ? jobs?.externalJobs?.[platform.platformName] || [] : jobs?.jobs || [];
}

/** The Jobs page's tiles: everything scanned, the rows it would list, and the ones applied to (a submitted-but-unconfirmed apply counts). */
export function jobStats(rows) {
  return {
    total: rows.length,
    relevant: rows.filter((j) => j.isRelevant && j.actionTaken).length,
    applied: rows.filter((j) => APPLIED_STATUSES.has(j.status)).length,
  };
}

/** The Jobs page lists only relevant jobs the agent acted on; "Applied" includes a submitted-but-unconfirmed apply. */
export function filterJobs(rows, { query = "", status = "Applied" } = {}) {
  const q = query.trim().toLowerCase();
  return rows.filter((j) => {
    if (!(j.isRelevant && j.actionTaken)) return false;
    const matchesSearch = !q || [j.jobTitle, j.hiringCompany, j.location].some((v) => (v || "").toLowerCase().includes(q));
    const matchesStatus = status === "All" || j.status === status || (status === "Applied" && APPLIED_STATUSES.has(j.status));
    return matchesSearch && matchesStatus;
  });
}

/* ---------------------------------------------------------------- */
/*  Schedule (desktop SchedulePage flows + useFreeTierStatus)         */
/* ---------------------------------------------------------------- */

export const FLOWS = [
  { key: "linkedin", label: "LinkedIn", blurb: "Scans posts, sends connection requests and messages the people behind them." },
  { key: "easyApply", label: "Easy Apply", blurb: "Scrapes jobs, checks relevance and auto-applies to the ones that fit." },
  { key: "jobReachOut", label: "Job Reach Out", blurb: "Finds people behind job postings, connects, then messages once accepted." },
  { key: "naukri", label: "Naukri", blurb: "Scrapes Naukri jobs, checks relevance and auto-applies." },
  { key: "foundit", label: "Foundit", blurb: "Scrapes Foundit jobs, checks relevance and auto-applies." },
  { key: "instahyre", label: "Instahyre", blurb: "Works the Instahyre queue, checks relevance and applies or declines." },
  { key: "monster", label: "Monster", blurb: "Scrapes Monster jobs, checks relevance and auto-applies." },
  { key: "jobDiscovery", label: "Career Pages", blurb: "Searches company career pages about every 6 hours, checks relevance and auto-applies." },
  { key: "gmail", label: "Email", blurb: "Sends recruiter emails and tracks replies in your inbox." },
];

// Desktop SchedulePage flows.js LIVE_COUNTERS.
export const LIVE_COUNTERS = [
  { key: "postsScraped", label: "posts scanned" },
  { key: "jobsScraped", label: "jobs found" },
  { key: "relevantFound", label: "relevant" },
  { key: "connectionsSent", label: "connections sent" },
  { key: "messagesSent", label: "messages sent" },
  { key: "applied", label: "applied" },
];

// The desktop beats every 30 seconds; after a few missed beats the live fields describe the past, not now.
export const LIVE_WINDOW_MS = 2 * 60 * 1000;
// Desktop freeTier.service FREE_WINDOW_MS: one free run per automation per rolling week.
export const FREE_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

/** Is the desktop app reporting right now? "never" when it has not sent its state since this view existed. */
export function agentPresence(agent, now = Date.now()) {
  if (!agent?.lastSeenAt) return "never";
  return now - new Date(agent.lastSeenAt).getTime() <= LIVE_WINDOW_MS ? "online" : "offline";
}

/**
 * One automation's state for the Schedule page. When the app is offline, "running" is not claimed: the last report may be stale.
 * On the free plan a used weekly run holds the next run back until it unlocks again, as the desktop's gateNextRunAt does.
 */
export function flowState(flowKey, agent, { paid, now = Date.now() } = {}) {
  const row = agent?.schedule?.[flowKey];
  const online = agentPresence(agent, now) === "online";
  const masterOff = agent?.masterSwitchOn === false;
  const on = row?.on ?? null;
  let nextRunAt = row?.nextRunAt ? new Date(row.nextRunAt).getTime() : null;
  const usedAt = agent?.freeRuns?.[flowKey];
  if (!paid && typeof usedAt === "number" && usedAt + FREE_WINDOW_MS > now) {
    nextRunAt = Math.max(nextRunAt ?? 0, usedAt + FREE_WINDOW_MS);
  }
  let state = "unknown";
  if (!row) state = "unknown";
  else if (masterOff) state = "paused";
  else if (on === false) state = "off";
  else if (online && row.running) state = "running";
  else if (nextRunAt) state = "scheduled";
  else state = "idle";
  return { state, on, nextRunAt, lastRunAt: row?.lastRunAt ?? null, running: online && !!row?.running };
}

export function formatCountdown(ms) {
  if (ms <= 0) return "any moment";
  const minutes = Math.round(ms / 60000);
  if (minutes < 60) return `in ${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `in ${hours}h ${minutes % 60}m`;
  const days = Math.floor(hours / 24);
  return `in ${days}d ${hours % 24}h`;
}

export function formatDuration(ms) {
  const totalMinutes = Math.floor((ms || 0) / 60000);
  const hours = Math.floor(totalMinutes / 60);
  return hours ? `${hours}h ${totalMinutes % 60}m` : `${totalMinutes}m`;
}

/* ---------------------------------------------------------------- */
/*  Tailor Resume (desktop TailoredHistory)                           */
/* ---------------------------------------------------------------- */

// Desktop TailoredHistory.jsx source labels.
export const RESUME_CHANNEL_LABELS = {
  manual: "Manual",
  developer_preview: "Preview",
  gmail: "Recruiter email",
  linkedin_message: "LinkedIn message",
  ats_apply: "Job application",
};

export const RESUME_FILTERS = ["All", "Manual", "Automatic"];

export function filterResumes(resumes, { query = "", filter = "All" } = {}) {
  const q = query.trim().toLowerCase();
  return resumes.filter((r) => {
    const manual = r.channel === "manual" || r.channel === "developer_preview";
    const matchesFilter = filter === "All" || (filter === "Manual" ? manual : !manual);
    const matchesSearch = !q || [r.job?.title, r.job?.company, r.subject].some((v) => (v || "").toLowerCase().includes(q));
    return matchesFilter && matchesSearch;
  });
}
