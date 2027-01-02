/** Puts a subscription status's free access, a trial or a free coupon, into words. A coupon is called by its offerName and never a trial. */

const STARTS_WHEN = {
  signed_up: "when you sign up",
  app_downloaded: "when you download the app",
  job_profile_created: "when you finish your job profile in the app",
  platform_connected: "when you connect a job platform in the app",
};

const startsWhen = (step) => STARTS_WHEN[step] ?? STARTS_WHEN.job_profile_created;

export const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }) : null;

/** One sentence on where the account's free coupon stands, or null when it has none. */
export function couponMessage(subscription, now = Date.now()) {
  const coupon = subscription?.freeCoupon;
  if (!coupon) return null;
  const name = `Your ${coupon.offerName}`;
  if (!coupon.startedAt) {
    return `${name} is saved, and starts ${subscription.accessType === "paid" ? "when your current plan ends" : startsWhen(coupon.startsOn)}.`;
  }
  return new Date(coupon.endsAt).getTime() > now ? `${name} is active until ${formatDate(coupon.endsAt)}.` : `${name} has ended.`;
}

/** The account page's words for free access that is waiting, running or, for a coupon, ended. Null for a paid plan and for an account with neither. */
export function freeAccessText(subscription) {
  if (!subscription || subscription.accessType === "paid") return null;
  const isCoupon = subscription.trialKind === "free_coupon";
  const offer = subscription.freeCoupon?.offerName ?? "free access";

  if (subscription.accessType === "trial") {
    return isCoupon
      ? {
          label: "Active",
          title: `Your ${offer}`,
          blurb: `Your ${offer} is active and you have full access. Upgrade anytime to keep your agent working once it ends.`,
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
