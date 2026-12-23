import { describe, expect, it } from "vitest";
import { buildAxis, buildCards, buildGraph } from "./metrics.js";

const NOW = new Date("2026-12-19T12:00:00Z");

const dashboard = {
  posts: {
    counts: { posts_analyzed: 10, relevant_jobs: 4, connections_sent: 3, messages_sent: 2, emails_sent: 1 },
    recent: { posts_analyzed: [{ id: "p1", jobTitle: "SDE", createdAt: "2026-12-18T00:00:00Z" }] },
    relevantByDay: { "2026-12-18": 2, "2026-11-01": 9 },
    relevantByMonth: { "2026-12-01": 4 },
  },
  easyApply: { count: 2, total: 20, relevant: 6, relevantDates: ["2026-12-18T10:00:00Z"], recent: [] },
  easyAppliedDates: ["2026-12-17T10:00:00Z", "2026-12-17T23:30:00Z"],
  jobReachOut: { jobsAnalysed: 5, relevantJobs: 2, connectionsSent: 4, messagesSent: 1 },
};
const jobs = {
  jobs: [],
  externalJobs: {
    naukri: [
      { id: "n1", isRelevant: true, actionTaken: true, hasAppliedOnEasyApply: true, createdAt: "2026-12-10T00:00:00Z", updatedAt: "2026-12-18T00:00:00Z" },
      { id: "n2", isRelevant: true, actionTaken: false, hasAppliedOnEasyApply: false, createdAt: "2026-12-10T00:00:00Z" },
    ],
    monster: [{ id: "m1", isRelevant: true, actionTaken: true, hasAppliedOnEasyApply: true }],
    "ats-discovery": [{ id: "c1", isRelevant: true, actionTaken: true, hasAppliedOnEasyApply: false, createdAt: "2026-12-18T00:00:00Z" }],
  },
};

describe("buildCards", () => {
  const cards = buildCards(dashboard, jobs);

  // Job Reach Out shares the jobs table with Easy Apply, so it is split out of Easy Apply rather than added to the total.
  it("splits Job Reach Out out of Easy Apply without counting it twice", () => {
    expect(cards.scanned.total).toBe(10 + 20 + 2 + 1);
    expect(cards.scanned.breakdown.find((b) => b.key === "easyApply").value).toBe(15);
    expect(cards.scanned.breakdown.find((b) => b.key === "jobReachOut").value).toBe(5);
  });

  // A job the agent looked at but could do nothing with is not a relevant job found.
  it("counts portal jobs as relevant only when the agent acted on them", () => {
    expect(cards.relevant.breakdown.find((b) => b.key === "naukri").value).toBe(1);
    expect(cards.relevant.total).toBe(4 + 6 + 1 + 1);
  });

  // The desktop leaves Monster out of every dashboard card; the web must show the same numbers.
  it("leaves Monster out, as the desktop does", () => {
    expect(cards.applications.breakdown.some((b) => b.key === "monster")).toBe(false);
    expect(cards.applications.total).toBe(2 + 1);
  });

  it("adds Job Reach Out's connections and messages into Outreach", () => {
    expect(cards.outreach.total).toBe(3 + 2 + 1 + 4 + 1);
    expect(cards.outreach.breakdown.find((b) => b.key === "connections").value).toBe(7);
  });
});

describe("buildGraph", () => {
  // The axis is generated so that days with no activity still show; its window must match the backend's SQL.
  it("covers exactly the last 30 UTC days and the last 12 months", () => {
    const daily = buildAxis("daily", NOW);
    expect(daily).toHaveLength(30);
    expect(daily[29].key).toBe("2026-12-19");
    expect(daily[0].key).toBe("2026-11-20");
    expect(buildAxis("monthly", NOW)[0].key).toBe("2026-01-01");
  });

  // Applications land on the day the apply went through, in UTC, like the desktop's SQLite date().
  it("buckets each series on its UTC day and drops points outside the window", () => {
    const rows = Object.fromEntries(buildGraph(dashboard, jobs, "daily", NOW).map((r) => [r.key, r]));
    expect(rows["2026-12-18"].relevantJobs).toBe(2 + 1 + 1);
    expect(rows["2026-12-17"].easyApplied).toBe(2);
    expect(rows["2026-12-18"].naukriApplied).toBe(1);
    expect(rows["2026-11-01"]).toBeUndefined();
  });
});
