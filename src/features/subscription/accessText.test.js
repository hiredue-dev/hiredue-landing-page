import { describe, expect, it } from "vitest";
import { couponMessage, freeAccessText } from "./accessText.js";

const NOW = new Date("2027-01-02T10:00:00Z").getTime();
const coupon = (over = {}) => ({ code: "JOB720", offerName: "720 hours of free job hunt", freeDays: 30, startsOn: "app_downloaded", startedAt: null, endsAt: null, ...over });
const started = { startedAt: "2027-01-01T10:00:00Z", endsAt: "2027-01-31T10:00:00Z" };
const ended = { startedAt: "2026-11-01T10:00:00Z", endsAt: "2026-12-01T10:00:00Z" };

describe("couponMessage", () => {
  it("says until when a started coupon lasts", () => {
    expect(couponMessage({ accessType: "trial", freeCoupon: coupon(started) }, NOW)).toMatch(/^Your 720 hours of free job hunt is active until .*2027\.$/);
  });

  it.each([
    ["app_downloaded", "starts when you download the app."],
    ["job_profile_created", "starts when you finish your job profile in the app."],
    ["platform_connected", "starts when you connect a job platform in the app."],
  ])("names the step %s that starts a waiting coupon", (startsOn, ending) => {
    expect(couponMessage({ accessType: "none", freeCoupon: coupon({ startsOn }) }, NOW)).toBe(`Your 720 hours of free job hunt is saved, and ${ending}`);
  });

  it("tells someone with a plan that the coupon waits for the plan to end", () => {
    expect(couponMessage({ accessType: "paid", freeCoupon: coupon() }, NOW)).toBe("Your 720 hours of free job hunt is saved, and starts when your current plan ends.");
  });

  // Opening an old link again redeems it again, and the answer is the coupon as it stands now.
  it("says a used-up coupon has ended", () => {
    expect(couponMessage({ accessType: "none", freeCoupon: coupon(ended) }, NOW)).toBe("Your 720 hours of free job hunt has ended.");
  });

  it("is null without a coupon", () => {
    expect(couponMessage({ accessType: "none" }, NOW)).toBeNull();
    expect(couponMessage(null, NOW)).toBeNull();
  });
});

describe("freeAccessText", () => {
  const states = {
    waiting: { accessType: "none", trialPending: true, trialStartsOn: "platform_connected", trialDays: 30 },
    running: { accessType: "trial", trialEndsAt: started.endsAt, trialDaysRemaining: 29 },
    ended: { accessType: "none", isTrialExpired: true },
  };

  it.each(Object.entries(states))("never calls a %s coupon a trial", (_state, status) => {
    const text = freeAccessText({ ...status, trialKind: "free_coupon", freeCoupon: coupon() });
    const words = Object.values(text).join(" ");
    expect(words).toContain("720 hours of free job hunt");
    expect(words).not.toMatch(/trial/i);
  });

  it.each([
    ["app_downloaded", "when you download the app"],
    ["job_profile_created", "when you finish your job profile in the app"],
    ["platform_connected", "when you connect a job platform in the app"],
    // A backend from before the setting existed starts every trial at the job profile.
    [undefined, "when you finish your job profile in the app"],
  ])("says a waiting trial starts at the step the backend names (%s)", (trialStartsOn, when) => {
    const { title, blurb } = freeAccessText({ accessType: "none", trialPending: true, trialDays: 7, trialKind: "standard", trialStartsOn });
    expect(title).toBe("Your free trial is waiting");
    expect(blurb).toContain(`Your 7-day free trial starts ${when}`);
  });

  it("keeps calling a running trial a trial", () => {
    expect(freeAccessText({ accessType: "trial", trialKind: "student" })).toMatchObject({ label: "Free trial", title: "Free trial", endsLabel: "Trial ends" });
  });

  it("has nothing to say about a paid plan, or an account with nothing free", () => {
    expect(freeAccessText({ accessType: "paid", trialPending: true })).toBeNull();
    expect(freeAccessText({ accessType: "none" })).toBeNull();
    expect(freeAccessText({ accessType: "none", isTrialExpired: true, trialKind: "standard" })).toBeNull();
    expect(freeAccessText(null)).toBeNull();
  });
});
