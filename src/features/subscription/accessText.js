/** Puts a subscription status's free access, a trial or a free coupon, into words. A coupon is called by its offerName and never a trial. */

import { recurringPrice } from "./price.js";

const STARTS_WHEN = {
  signed_up: "when you sign up",
  app_downloaded: "when you download the app",
  job_profile_created: "when you finish your job profile in the app",
  platform_connected: "when you connect a job platform in the app",
};

const DAY_MS = 24 * 60 * 60 * 1000;

const startsWhen = (step) => STARTS_WHEN[step] ?? STARTS_WHEN.job_profile_created;

export const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }) : null;

/** The plan set to follow the free days of a coupon with autopay: {planName, amount, currency, interval, intervalCount, chargesAt}. Null once it is cancelled, charged or over. */
export function upcomingPlan(subscription) {
  const autopay = subscription?.freeCoupon?.autopay;
  return autopay && !autopay.cancelled && subscription.accessType === "trial" ? autopay : null;
}

const planStarts = (plan) => `Your ${plan.planName} plan starts on ${formatDate(plan.chargesAt)} at ${recurringPrice(plan)}.`;
const CHARGE_CANCELLED = "Autopay is cancelled, so you won't be charged.";

/** What someone agrees to by taking a plan with a coupon that needs a payment method. `price` is the plan's: {amount, currency, interval, intervalCount}. */
export function autopayTerms(freeDays, price, now = Date.now()) {
  return `${daysFree(freeDays)}, then ${recurringPrice(price)} from ${formatDate(now + freeDays * DAY_MS)}. Cancel before then and you pay nothing. Razorpay takes ₹5 to check your payment method and refunds it.`;
}

export const daysFree = (days) => `${days} ${days === 1 ? "day" : "days"} free`;

/** Where the account's free coupon stands, in a sentence or two, or null when it has none. */
export function couponMessage(subscription, now = Date.now()) {
  const coupon = subscription?.freeCoupon;
  if (!coupon) return null;
  const name = `Your ${coupon.offerName}`;
  if (!coupon.startedAt) {
    return `${name} is saved, and starts ${subscription.accessType === "paid" ? "when your current plan ends" : startsWhen(coupon.startsOn)}.`;
  }
  if (new Date(coupon.endsAt).getTime() <= now) return `${name} has ended.`;
  const plan = upcomingPlan(subscription);
  if (plan) return `${name} is active. ${planStarts(plan)} You can cancel before then on your account page.`;
  const active = `${name} is active until ${formatDate(coupon.endsAt)}.`;
  return coupon.autopay?.cancelled ? `${active} ${CHARGE_CANCELLED}` : active;
}

/** The account page's words for free access that is waiting, running or, for a coupon, ended. Null for a paid plan and for an account with neither. */
export function freeAccessText(subscription, now = Date.now()) {
  if (!subscription || subscription.accessType === "paid") return null;
  const isCoupon = subscription.trialKind === "free_coupon";
  const offer = subscription.freeCoupon?.offerName ?? "free access";

  const plan = upcomingPlan(subscription);
  if (plan) {
    // Access runs a little past the charge date, so the page can be open while the first payment is being taken.
    const isDue = new Date(plan.chargesAt).getTime() <= now;
    return {
      label: "Active",
      title: `Your ${offer}`,
      blurb: isDue
        ? `Your ${offer} has ended. The first payment for your ${plan.planName} plan, ${recurringPrice(plan)}, is due now.`
        : `Your ${offer} is active. ${planStarts(plan)} Cancel before then and you pay nothing.`,
      cancelBlurb: isDue
        ? "Your access ends now. A payment that has already been taken stays on your account."
        : `You keep your ${offer} until ${formatDate(plan.chargesAt)} and won't be charged. You can choose a plan again at any time, but not with this coupon.`,
    };
  }

  if (subscription.accessType === "trial") {
    return isCoupon
      ? {
          label: "Active",
          title: `Your ${offer}`,
          blurb: subscription.freeCoupon?.autopay?.cancelled
            ? `Your ${offer} is active until ${formatDate(subscription.freeCoupon.endsAt)}. ${CHARGE_CANCELLED} Choose a plan anytime to keep your agent working once it ends.`
            : `Your ${offer} is active and you have full access. Upgrade anytime to keep your agent working once it ends.`,
          endsLabel: "Ends",
        }
      : {
          label: "Free trial",
          title: "Free trial",
          blurb: "You have full access while your trial runs. Upgrade anytime to keep your agent working once it ends.",
          endsLabel: "Trial ends",
        };
  }

  if (subscription.trialPending) {
    const length = subscription.trialDays ? `${subscription.trialDays}-day ` : "";
    return {
      label: isCoupon ? "Not started" : "Trial not started",
      title: isCoupon ? `Your ${offer} is waiting` : "Your free trial is waiting",
      blurb: `Your ${isCoupon ? offer : `${length}free trial`} starts ${startsWhen(subscription.trialStartsOn)}, so you don't lose any time before you're ready.`,
    };
  }

  if (isCoupon && subscription.isTrialExpired) {
    return {
      label: "Ended",
      title: `Your ${offer} has ended`,
      blurb: "Pick a plan to switch your agent back on: daily applications, recruiter outreach and tracking.",
    };
  }
  return null;
}
