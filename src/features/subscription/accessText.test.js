import { describe, expect, it } from "vitest";
import { autopayTerms, couponMessage, freeAccessText, upcomingPlan } from "./accessText.js";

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

describe("a coupon with autopay", () => {
  const autopay = { planName: "Pro", amount: 99900, currency: "INR", interval: "Month", intervalCount: 1, chargesAt: started.endsAt, cancelled: false };
  const status = (over = {}) => ({ accessType: "trial", trialKind: "free_coupon", trialEndsAt: started.endsAt, freeCoupon: coupon({ ...started, offerName: "free month", autopay: { ...autopay, ...over } }) });

  // Someone is about to hand over a payment method on the strength of this sentence.
  it("states the free days, the price after them, how to pay nothing, and the refunded check", () => {
    expect(autopayTerms(30, { amount: 99900, currency: "INR", interval: "month", intervalCount: 1 }, NOW)).toMatch(
      /^30 days free, then ₹999 a month from .*2027\. Cancel before then and you pay nothing\. Razorpay takes ₹5 to check your payment method and refunds it\.$/,
    );
    expect(autopayTerms(1, { amount: 270050, currency: "INR", interval: "month", intervalCount: 3 }, NOW)).toMatch(/^1 day free, then ₹2,700\.50 every 3 months from /);
  });

  it("says when the plan starts and what it costs, and never offers another plan", () => {
    const { blurb, cancelBlurb } = freeAccessText(status(), NOW);
    expect(blurb).toMatch(/^Your free month is active\. Your Pro plan starts on .*2027 at ₹999 a month\. Cancel before then and you pay nothing\.$/);
    expect(cancelBlurb).toMatch(/^You keep your free month until .*2027 and won't be charged\./);
    expect(`${blurb} ${cancelBlurb}`).not.toMatch(/upgrade|trial/i);
    expect(couponMessage(status(), NOW)).toMatch(/Your Pro plan starts on .*2027 at ₹999 a month\. You can cancel before then on your account page\.$/);
  });

  // Access outlasts the charge date by a few days, and "starts on" a past date with "pay nothing" would be false then.
  it("stops promising a free cancel once the first payment is due", () => {
    const { blurb, cancelBlurb } = freeAccessText(status(), new Date(started.endsAt).getTime());
    expect(blurb).toBe("Your free month has ended. The first payment for your Pro plan, ₹999 a month, is due now.");
    expect(cancelBlurb).not.toMatch(/won't be charged/);
  });

  it("says nothing will be charged once autopay is cancelled", () => {
    const cancelled = status({ cancelled: true });
    for (const text of [freeAccessText(cancelled, NOW).blurb, couponMessage(cancelled, NOW)]) {
      expect(text).toMatch(/^Your free month is active until .*2027\. Autopay is cancelled, so you won't be charged\./);
    }
  });

  it("has an upcoming plan only until it is cancelled, charged or over", () => {
    expect(upcomingPlan(status())).toMatchObject({ planName: "Pro" });
    expect(upcomingPlan(status({ cancelled: true }))).toBeNull();
    expect(upcomingPlan({ ...status(), accessType: "paid" })).toBeNull();
    expect(upcomingPlan({ ...status(), accessType: "none" })).toBeNull();
    expect(upcomingPlan({ accessType: "trial", trialKind: "standard" })).toBeNull();
  });
});
