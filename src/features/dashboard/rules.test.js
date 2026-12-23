import { describe, expect, it } from "vitest";
import {
  agentPresence,
  emailMessages,
  filterJobs,
  filterPosts,
  flowState,
  FREE_WINDOW_MS,
  groupOutreachByJob,
  linkedinMessages,
  pipelineColumns,
  reviewGroupOf,
} from "./rules.js";

const NOW = Date.parse("2026-12-19T12:00:00Z");

describe("groupOutreachByJob", () => {
  // A job with no best match is a placeholder the user cannot act on; the desktop shows no card for it.
  it("shows one card per job with a best match, others ranked behind it", () => {
    const cards = groupOutreachByJob([
      { id: "a", jobId: "j1", isBestMatch: true, name: "Poster", sourceSection: "hiring_team" },
      { id: "b", jobId: "j1", isBestMatch: false, name: "Modal", sourceSection: "reach_out_modal" },
      { id: "c", jobId: "j1", isBestMatch: false, name: "Inline", sourceSection: "reach_out_inline" },
      { id: "d", jobId: "j2", isBestMatch: false, name: "Nobody picked" },
      { id: "e", jobId: "j3", isBestMatch: true, status: "no target" },
    ]);
    expect(cards.map((c) => c.id)).toEqual(["a"]);
    expect(cards[0].otherPeople.map((p) => p.name)).toEqual(["Inline", "Modal"]);
  });
});

describe("messaging", () => {
  // A message the monitor held back on purpose would only be held back again; the desktop never offers it.
  it("groups Job Reach Out messages like the desktop's reviewStatusOf", () => {
    const base = { isBestMatch: true, messageBody: "Hi" };
    expect(reviewGroupOf({ ...base, status: "responded" })).toBe("Message Sent");
    expect(reviewGroupOf({ ...base, status: "connected", shouldSendMessage: true })).toBe("Message Scheduled");
    expect(reviewGroupOf({ ...base, status: "connected", shouldSendMessage: false })).toBe("Not Scheduled");
    expect(reviewGroupOf({ ...base, status: "connected", lastError: "message not sent: colleague" })).toBeNull();
    expect(reviewGroupOf({ ...base, status: "failed" })).toBeNull();
    expect(reviewGroupOf({ ...base, messageBody: "  ", status: "responded" })).toBeNull();
  });

  it("lists LinkedIn post drafts by whether they are scheduled, and only relevant unscheduled ones", () => {
    const messages = linkedinMessages(
      [
        { id: "1", status: "newly added", shouldSendLinkedinMessage: true },
        { id: "2", status: "connection pending", shouldSendLinkedinMessage: false, isRelevant: true },
        { id: "3", status: "newly added", shouldSendLinkedinMessage: false, isRelevant: false },
        { id: "4", status: "responded" },
      ],
      []
    );
    expect(messages.map((m) => [m.id, m.group])).toEqual([["1", "Message Scheduled"], ["2", "Not Scheduled"], ["4", "Message Sent"]]);
  });

  // The Gmail flow skips a post with no address, so an unsent one without it is never listed.
  it("lists only sendable emails, and every sent one", () => {
    const messages = emailMessages([
      { id: "1", shouldEmailRecruiter: true, mentionedEmail: "r@x.com" },
      { id: "2", shouldEmailRecruiter: true, mentionedEmail: null },
      { id: "3", shouldEmailRecruiter: true, mentionedEmail: "r@x.com", status: "discarded" },
      { id: "4", isEmailSent: true, mentionedEmail: "r@x.com" },
    ]);
    expect(messages.map((m) => [m.id, m.group])).toEqual([["1", "Message Scheduled"], ["4", "Message Sent"]]);
  });
});

describe("lists", () => {
  it("lists relevant posts only, and reads 'Pending' as a pending connection", () => {
    const posts = [
      { id: "1", isRelevant: true, status: "connection pending", createdAt: "2026-12-18T00:00:00Z" },
      { id: "2", isRelevant: false, status: "connection pending", createdAt: "2026-12-18T00:00:00Z" },
      { id: "3", isRelevant: true, status: "newly added", createdAt: "2026-10-01T00:00:00Z" },
    ];
    expect(filterPosts(posts, { status: "Pending" }, NOW).map((p) => p.id)).toEqual(["1"]);
    expect(filterPosts(posts, { date: "Last 7 days" }, NOW).map((p) => p.id)).toEqual(["1"]);
  });

  // "Applied" on the Jobs page includes a submit the ATS never confirmed; a job nothing happened to is never listed.
  it("lists acted-on jobs, counting an unconfirmed submit as applied", () => {
    const rows = [
      { id: "1", isRelevant: true, actionTaken: true, status: "Submitted" },
      { id: "2", isRelevant: true, actionTaken: false, status: "Pending" },
      { id: "3", isRelevant: true, actionTaken: true, status: "Not Applied" },
    ];
    expect(filterJobs(rows).map((j) => j.id)).toEqual(["1"]);
    expect(filterJobs(rows, { status: "All" }).map((j) => j.id)).toEqual(["1", "3"]);
  });

  it("puts a post in Message/Mail sent once, even when both a message and an email went out", () => {
    const cols = pipelineColumns([{ id: "1", status: "message sent", isEmailSent: true, isRelevant: true }], { jobs: [], externalJobs: {} });
    expect(cols.message).toHaveLength(1);
    expect(cols.relevant).toHaveLength(1);
  });
});

describe("schedule", () => {
  const fresh = new Date(NOW - 30_000).toISOString();

  // A stale report must not tell the user an automation is running right now.
  it("does not claim a run is in progress when the app has stopped reporting", () => {
    const agent = { lastSeenAt: new Date(NOW - 10 * 60_000).toISOString(), schedule: { linkedin: { on: true, running: true } } };
    expect(agentPresence(agent, NOW)).toBe("offline");
    expect(flowState("linkedin", agent, { paid: true, now: NOW }).state).not.toBe("running");
    expect(agentPresence({}, NOW)).toBe("never");
  });

  // On the free plan a used weekly run holds the next run back, as the desktop's gateNextRunAt does.
  it("holds a free user's next run until the weekly run unlocks", () => {
    const usedAt = NOW - 24 * 3600_000;
    const agent = { lastSeenAt: fresh, freeRuns: { linkedin: usedAt }, schedule: { linkedin: { on: true, running: false, nextRunAt: new Date(NOW + 3600_000).toISOString() } } };
    expect(flowState("linkedin", agent, { paid: false, now: NOW }).nextRunAt).toBe(usedAt + FREE_WINDOW_MS);
    expect(flowState("linkedin", agent, { paid: true, now: NOW }).nextRunAt).toBe(NOW + 3600_000);
  });

  it("reports the master switch before a flow's own switch", () => {
    const agent = { lastSeenAt: fresh, masterSwitchOn: false, schedule: { linkedin: { on: true } } };
    expect(flowState("linkedin", agent, { paid: true, now: NOW }).state).toBe("paused");
    expect(flowState("gmail", agent, { paid: true, now: NOW }).state).toBe("unknown");
  });
});
