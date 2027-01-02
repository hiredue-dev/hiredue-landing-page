"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";

import { Eyebrow, Reveal } from "@/components/site/ui/Primitives";
import { useAuth } from "@/features/auth/context/AuthContext.jsx";
import { useAuthModal } from "@/features/auth/components/FloatingAuthModal.jsx";
import { couponMessage, formatDate, freeAccessText, upcomingPlan } from "@/features/subscription/accessText.js";
import { recurringPrice } from "@/features/subscription/price.js";
import { cancelSubscription, getPortalLink } from "@/features/subscription/services/subscriptionService.js";
import { assets } from "@/lib/assets";
import { Busy } from "@/components/site/ui/Spinner";
import { Button } from "@/components/site/ui/Button";

/** One labelled fact on the plan card. */
function Fact({ label, value, dark }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className={clsx("text-[14px] leading-[1.3] font-medium", dark ? "text-grey" : "text-dim")}>{label}</dt>
      <dd className={clsx("text-[18px] leading-[1.3] font-semibold", dark ? "text-white" : "text-ink")}>{value}</dd>
    </div>
  );
}

export default function AccountPage() {
  const { user, isAuthenticated, isLoading, subscription, logout, refreshSubscription } =
    useAuth();
  const router = useRouter();
  const { showModal } = useAuthModal();
  const [portalLoading, setPortalLoading] = useState(false);
  const [portalError, setPortalError] = useState(null);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  /* Signed out — usually a "Manage subscription" link from an email or the
     desktop app. Ask for the sign-in right here rather than bouncing to the
     home page; once signed in, this page simply renders. Skipped after
     logging out on purpose, which heads home instead. */
  const loggingOut = useRef(false);
  const signedOut = !isLoading && !isAuthenticated;
  useEffect(() => {
    if (signedOut && !loggingOut.current) showModal({ view: "signin", redirectTo: "/account" });
  }, [signedOut, showModal]);

  useEffect(() => {
    if (isAuthenticated) refreshSubscription();
  }, [isAuthenticated, refreshSubscription]);

  const handlePortal = async () => {
    setPortalLoading(true);
    setPortalError(null);
    try {
      const response = await getPortalLink();
      const url = response.data?.portalUrl || response.data?.link || response.data?.url;
      if (!response.success) {
        throw new Error(
          (typeof response.error === "string" && response.error) ||
            response.error?.message ||
            response.message ||
            `Portal request failed (status ${response.status})`,
        );
      }
      if (!url) {
        throw new Error("Portal URL missing from the response.");
      }
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      // Only the "Manage subscription" button below reaches this, and that
      // only shows for a paid plan — so a failure here is an actual problem,
      // not the routine "trial has no billing account yet" case. Still,
      // console.warn rather than .error: Next's dev overlay treats any
      // console.error as an unhandled-looking crash, and this is already
      // shown to the user via the notice below.
      console.warn("[Account] portal error:", err);
      setPortalError(err.message || "Unable to open the billing portal.");
    } finally {
      setPortalLoading(false);
    }
  };

  const handleCancel = async () => {
    setCancelling(true);
    setPortalError(null);
    try {
      const response = await cancelSubscription();
      if (!response.success) {
        throw new Error(
          (typeof response.error === "string" && response.error) ||
            response.message ||
            "Unable to cancel the subscription.",
        );
      }
      setConfirmingCancel(false);
      await refreshSubscription();
    } catch (err) {
      console.warn("[Account] cancel error:", err);
      setPortalError(err.message || "Unable to cancel the subscription.");
    } finally {
      setCancelling(false);
    }
  };

  const handleLogout = async () => {
    loggingOut.current = true;
    await logout();
    router.replace("/");
  };

  if (isLoading) return <AccountSkeleton />;
  if (!isAuthenticated) return <SignedOut onSignIn={() => showModal({ view: "signin", redirectTo: "/account" })} />;

  // `accessType` distinguishes a paid plan from a trial; `hasActiveSubscription`
  // alone can't, because a live trial is deliberately "active" too (it grants
  // the same product access). Using it by itself to decide whether to show
  // "Manage subscription" sent every trial user's click straight into the
  // "no billing account yet" error the portal returns for a trial row — that
  // account genuinely has nothing in Dodo to manage yet.
  const accessType = subscription?.accessType ?? "none";
  const isPaid = accessType === "paid";
  const isTrial = accessType === "trial";
  // Free access is reserved but its clock hasn't started; the backend says which step starts it.
  const isTrialPending = !isPaid && !isTrial && !!subscription?.trialPending;
  const freeText = freeAccessText(subscription);
  // A plan or trial is giving access while a free coupon is saved for later.
  const couponWaiting = (isPaid || isTrial) && subscription?.freeCoupon && !subscription.freeCoupon.startedAt;

  // Razorpay has no customer portal, so a plan it bills is managed here: this
  // page is where "Manage subscription" in the desktop app lands. Asking the
  // backend for a portal link would only hand back this page's own address.
  const managedHere = isPaid && subscription?.paymentProvider === "razorpay";
  // Free days with a plan set to start after them: cancelling stops the first charge.
  const planAhead = upcomingPlan(subscription);
  // Cancelled, but paid up to the end of the current period.
  const endsAtPeriodEnd = isPaid && !!subscription?.cancelAtPeriodEnd;

  const renewalDate = formatDate(subscription?.currentPeriodEnd);
  const trialEndDate = formatDate(subscription?.trialEndsAt);
  const daysLeft = subscription?.trialDaysRemaining;

  const status = isPaid
    ? endsAtPeriodEnd
      ? { label: "Ending soon", className: "bg-[rgba(245,158,11,0.18)] text-[#fbbf24]" }
      : { label: "Active", className: "bg-[rgba(16,185,129,0.18)] text-[#34d399]" }
    : isTrial || isTrialPending
      ? { label: freeText.label, className: "bg-[rgba(64,106,228,0.12)] text-brand" }
      : { label: freeText?.label ?? "No plan", className: "bg-white text-dim" };

  const planTitle = isPaid
    ? subscription?.productName || "HireDue Pro"
    : (freeText?.title ?? "You're not subscribed");

  const planBlurb = isPaid
    ? endsAtPeriodEnd
      ? `Your subscription is cancelled and won't renew. You keep full access until ${renewalDate || "the end of the current period"}, and you won't be charged again.`
      : "Your agent is searching, applying and reaching out every day."
    : (freeText?.blurb ?? "Pick a plan to switch your agent on: daily applications, recruiter outreach and tracking.");

  return (
    <AccountShell>
      <div className="flex flex-col gap-[40px]">
        <Reveal className="flex flex-col items-center gap-2.5 text-center">
          <Eyebrow>Your account</Eyebrow>
          <h1 className="t-h2">Manage your plan</h1>
          <p className="t-body-lg break-all">{user?.email}</p>
        </Reveal>

        {/* ---- Plan ---- */}
        <Reveal y={30}>
          <div
            className={clsx(
              "flex flex-col gap-[30px] overflow-hidden rounded-[30px] p-[30px] sm:p-[40px]",
              isPaid ? "bg-[linear-gradient(132deg,#323232_0%,#000_100%)]" : "bg-surface",
            )}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <span className={clsx("text-[16px] leading-[1.3] font-medium", isPaid ? "text-grey" : "text-dim")}>
                  Current plan
                </span>
                <h2 className={clsx("t-h4", isPaid && "text-white")}>{planTitle}</h2>
              </div>
              <span
                className={clsx(
                  "rounded-full px-4 py-2 text-[14px] leading-[1.3] font-semibold",
                  status.className,
                )}
              >
                {status.label}
              </span>
            </div>

            <p className={clsx("max-w-[560px] text-[18px] leading-[1.4] font-medium", isPaid ? "text-[#edf1f4]" : "text-dim")}>
              {planBlurb}
              {couponWaiting && ` ${couponMessage(subscription)}`}
            </p>

            {(isPaid && renewalDate) || isTrial ? (
              <dl
                className={clsx(
                  "grid gap-6 border-t pt-[30px] sm:grid-cols-2",
                  isPaid ? "border-white/15" : "border-line",
                )}
              >
                {isPaid && renewalDate && (
                  <Fact dark label={endsAtPeriodEnd ? "Access until" : "Next renewal"} value={renewalDate} />
                )}
                {isPaid && (
                  <Fact dark label="Billing" value={endsAtPeriodEnd ? "Won't renew" : "Renews automatically"} />
                )}
                {planAhead && <Fact label="Plan" value={planAhead.planName} />}
                {planAhead && <Fact label="Price" value={recurringPrice(planAhead)} />}
                {planAhead && <Fact label="First charge" value={formatDate(planAhead.chargesAt)} />}
                {isTrial && !planAhead && trialEndDate && <Fact label={freeText.endsLabel} value={trialEndDate} />}
                {isTrial && typeof daysLeft === "number" && (
                  <Fact label="Time left" value={`${daysLeft} ${daysLeft === 1 ? "day" : "days"}`} />
                )}
              </dl>
            ) : null}

            {(managedHere || planAhead) && confirmingCancel && (
              <div className={clsx("rounded-[20px] p-5 ring-1", isPaid ? "bg-white/10 ring-white/15" : "bg-white ring-line")}>
                <p className={clsx("text-[18px] leading-[1.3] font-semibold", isPaid ? "text-white" : "text-ink")}>
                  {planAhead ? "Cancel autopay?" : "Cancel your subscription?"}
                </p>
                <p className={clsx("mt-1.5 text-[16px] leading-[1.4] font-medium", isPaid ? "text-[#edf1f4]" : "text-dim")}>
                  {planAhead
                    ? freeText.cancelBlurb
                    : `You keep full access until ${renewalDate || "the end of the current period"} and won't be charged again. A cancelled subscription can't be restarted — you would subscribe again from the pricing page.`}
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <Button variant={isPaid ? "white" : "ink"} onClick={handleCancel} disabled={cancelling}>
                    <Busy busy={cancelling} label="Cancelling…">{planAhead ? "Yes, cancel autopay" : "Yes, cancel subscription"}</Busy>
                  </Button>
                  <Button variant={isPaid ? "ghost" : "outline"} onClick={() => setConfirmingCancel(false)} disabled={cancelling}>
                    {planAhead ? "Keep my plan" : "Keep subscription"}
                  </Button>
                </div>
              </div>
            )}

            {portalError && (
              <p
                role="alert"
                className={clsx(
                  "rounded-[16px] px-5 py-4 text-[15px] leading-[1.3] font-medium",
                  isPaid ? "bg-[rgba(245,28,35,0.16)] text-[#fca5a5]" : "bg-danger-05 text-danger ring-1 ring-danger/20",
                )}
              >
                {portalError}
              </p>
            )}

            {!((managedHere && endsAtPeriodEnd) || ((managedHere || planAhead) && confirmingCancel)) && (
              <div className="flex flex-wrap gap-3">
                {managedHere || planAhead ? (
                  <Button variant={isPaid ? "ghost" : "outline"} onClick={() => setConfirmingCancel(true)}>
                    {planAhead ? "Cancel autopay" : "Cancel subscription"}
                  </Button>
                ) : isPaid ? (
                  <Button variant="white" onClick={handlePortal} disabled={portalLoading}>
                    <Busy busy={portalLoading} label="Opening portal…">Manage subscription</Busy>
                  </Button>
                ) : isTrialPending ? (
                  <>
                    <Button variant="primary" onClick={() => router.push("/download")}>
                      Download the app
                    </Button>
                    <Button variant="outline" onClick={() => router.push("/#pricing")}>
                      View plans
                    </Button>
                  </>
                ) : (
                  <Button variant="primary" onClick={() => router.push("/#pricing")}>
                    {isTrial ? "Upgrade plan" : "View plans"}
                  </Button>
                )}
              </div>
            )}
          </div>
        </Reveal>

        {/* ---- Desktop app + sign out ---- */}
        <Reveal y={30} delay={0.1} className="grid gap-5 md:grid-cols-2">
          <div className="relative flex min-h-[230px] flex-col justify-between gap-6 overflow-hidden rounded-[30px] bg-[linear-gradient(#e2f5ff_0%,#fff_100%)] p-[30px] ring-1 ring-line-70">
            <div className="relative z-1 flex flex-col gap-2">
              <h3 className="t-h5">Desktop app</h3>
              <p className="t-body-lg max-w-[300px]">
                Your agent runs from the HireDue app for macOS and Windows.
              </p>
            </div>
            <Button variant="ink" className="relative z-1 self-start" onClick={() => router.push("/download")}>
              Download the app
            </Button>
            <Image
              src={assets.pricing.enterprise}
              alt=""
              width={455}
              height={180}
              className="pointer-events-none absolute -right-[120px] -bottom-[50px] w-[380px] max-w-none opacity-80"
            />
          </div>

          <div className="flex min-h-[230px] flex-col justify-between gap-6 rounded-[30px] bg-surface p-[30px]">
            <div className="flex flex-col gap-2">
              <h3 className="t-h5">Sign out</h3>
              <p className="t-body-lg max-w-[320px]">
                Sign out of this browser. You&apos;ll need to log in again to reach your account.
              </p>
            </div>
            <Button variant="outline" className="self-start bg-white" onClick={handleLogout}>
              Log out
            </Button>
          </div>
        </Reveal>
      </div>
    </AccountShell>
  );
}

/** Same frame as the page, so nothing jumps when the account loads. */
function AccountShell({ children }) {
  return (
    <section className="relative pt-[140px] pb-[100px] min-[810px]:pt-[170px] min-[810px]:pb-[140px] min-[1200px]:pt-[194px]">
      <div className="mx-auto w-full max-w-[900px] px-[30px]">{children}</div>
    </section>
  );
}

function AccountSkeleton() {
  return (
    <AccountShell>
      <div aria-busy="true" aria-label="Loading your account" className="flex animate-pulse flex-col gap-[40px] motion-reduce:animate-none">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-32 rounded-full bg-surface" />
          <div className="h-12 w-72 rounded-[12px] bg-surface" />
          <div className="h-5 w-56 rounded bg-surface" />
        </div>
        <div className="h-[320px] rounded-[30px] bg-surface" />
      </div>
    </AccountShell>
  );
}

function SignedOut({ onSignIn }) {
  return (
    <AccountShell>
      <div className="flex flex-col items-center gap-2.5 text-center">
        <Eyebrow>Your account</Eyebrow>
        <h1 className="t-h2">Log in to manage your plan</h1>
        <p className="t-body-lg max-w-[520px]">
          Your plan, billing and subscription settings are here once you&apos;re signed in.
        </p>
        <Button variant="primary" onClick={onSignIn} className="mt-5">
          Log in
        </Button>
      </div>
    </AccountShell>
  );
}
