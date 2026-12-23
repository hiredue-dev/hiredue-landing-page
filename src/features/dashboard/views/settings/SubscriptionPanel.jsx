"use client";

// The desktop's Settings → Subscription tab (SubscriptionPanel and ReleaseNotesCard), read-only: billing is managed on the account page of the website.
import { ArrowRight, Award, Calendar, Check, CreditCard, ExternalLink, TriangleAlert } from "lucide-react";
import { useAuth } from "@/features/auth/context/AuthContext";
import { useAgent, useDashboardLinks } from "../../components/DashboardShell.jsx";
import { FREE_WINDOW_MS } from "../../rules.js";
import { styles } from "./styles.js";

const FEATURE_LABELS = {
  feature_1: "Core Feature 1",
  feature_2: "Core Feature 2",
  feature_3: "Core Feature 3",
  advanced_jobs: "Advanced Jobs",
  unlimited_jobs: "Unlimited Jobs",
  job_tracking: "Job Tracking",
};

const SUBSCRIPTION_STATUS_META = {
  active: { label: "Active", color: "var(--hd-emerald-400)", bg: "color-mix(in srgb, var(--hd-emerald-400) 18%, transparent)" },
  // `trial` is what the backend emits for an app-granted free trial; `trialing` is kept for any older payload.
  trial: { label: "Free trial", color: "var(--hd-blue-400)", bg: "color-mix(in srgb, var(--hd-blue-400) 18%, transparent)" },
  trialing: { label: "Trial", color: "var(--hd-blue-400)", bg: "color-mix(in srgb, var(--hd-blue-400) 18%, transparent)" },
  on_hold: { label: "On hold", color: "var(--hd-amber-400)", bg: "color-mix(in srgb, var(--hd-amber-400) 18%, transparent)" },
  paused: { label: "Paused", color: "var(--hd-amber-400)", bg: "color-mix(in srgb, var(--hd-amber-400) 18%, transparent)" },
  cancelled: { label: "Cancelled", color: "var(--hd-red-400)", bg: "color-mix(in srgb, var(--hd-red-400) 18%, transparent)" },
  expired: { label: "Expired", color: "var(--hd-red-400)", bg: "color-mix(in srgb, var(--hd-red-400) 18%, transparent)" },
  failed: { label: "Payment failed", color: "var(--hd-red-400)", bg: "color-mix(in srgb, var(--hd-red-400) 18%, transparent)" },
};

// The desktop's free-plan buckets (electron/services/freeTier.service.cjs BUCKET_LABELS), in its order.
const BUCKET_LABELS = {
  linkedin: "LinkedIn networking",
  easyApply: "Easy Apply",
  jobReachOut: "Job reach-out",
  naukri: "Naukri",
  foundit: "Foundit",
  instahyre: "Instahyre",
  jobDiscovery: "Career pages",
  gmail: "Email tracking",
};

const prettifyFeature = (key) =>
  String(key)
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

const formatDate = (iso) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
};

const daysLeft = (iso) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return Math.max(0, Math.ceil((d.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
};

/** This week's free-plan allowance as the desktop last reported it; nothing when it has not reported one. */
function FreeTierAllowance() {
  const agent = useAgent();
  const used = agent?.data?.freeRuns;
  if (!used || typeof used !== "object") return null;
  const now = Date.now();
  const formatUnlock = (ts) => new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" });

  return (
    <div style={styles.freeTierList}>
      <span style={styles.freeTierHeading}>This week&apos;s free runs</span>
      {Object.entries(BUCKET_LABELS).map(([bucket, label]) => {
        const usedAt = typeof used[bucket] === "number" ? used[bucket] : null;
        const nextAvailableAt = usedAt === null ? null : usedAt + FREE_WINDOW_MS;
        const available = nextAvailableAt === null || nextAvailableAt <= now;
        return (
          <div key={bucket} style={styles.freeTierRow}>
            <span style={styles.freeTierLabel}>{label}</span>
            <span style={{ ...styles.freeTierBadge, ...(available ? styles.freeTierBadgeReady : styles.freeTierBadgeSpent) }}>
              {available ? "Available" : `Used · back ${formatUnlock(nextAvailableAt)}`}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function ReleaseCard() {
  const agent = useAgent();
  const version = agent?.data?.appVersion;
  if (!version) return null;
  return (
    <div style={styles.subReleaseCard}>
      <div>
        <h3 style={styles.subReleaseTitle}>What&apos;s new</h3>
        <p style={styles.subReleaseText}>You&apos;re on HireDue {version}</p>
      </div>
    </div>
  );
}

function Plan() {
  const { subscription } = useAuth();
  const { site } = useDashboardLinks();
  const accountUrl = site("/account");

  // Null until the plan has loaded; showing the free plan then would misstate a paying user's plan.
  if (!subscription) {
    return (
      <div style={styles.subWrap}>
        <div className="hd-skeleton" style={{ height: "16rem", borderRadius: "var(--radius-lg)" }} />
      </div>
    );
  }

  if (!subscription.hasActiveSubscription) {
    const trialEnded = !!subscription.isTrialExpired;
    return (
      <div style={styles.subWrap}>
        <div style={styles.subEmptyCard}>
          <div style={styles.subEmptyIcon}>
            <Award size={30} />
          </div>
          <h2 style={styles.subEmptyTitle}>{trialEnded ? "Your free trial has ended" : "You're on the Free plan"}</h2>
          <p style={styles.subEmptyText}>
            The free plan runs each automation once a week. Upgrade to HireDue Pro for daily automated outreach, recruiter messaging, and job tracking.
          </p>
          <FreeTierAllowance />
          <a href={accountUrl} style={{ ...styles.subUpgradeBtn, textDecoration: "none", display: "inline-block" }}>
            View plans
          </a>
        </div>
      </div>
    );
  }

  const { productName, status, features = [], currentPeriodEnd, cancelledAt, accessType, trialEndsAt, trialDaysRemaining } = subscription;
  const isTrial = accessType === "trial";
  const isCancelling = !!cancelledAt;
  const statusInfo = SUBSCRIPTION_STATUS_META[status] || {
    label: status ? prettifyFeature(status) : "Unknown",
    color: "#cbd5e1",
    bg: "color-mix(in srgb, var(--hd-slate-300) 18%, transparent)",
  };
  const effectiveEnd = isTrial ? (trialEndsAt ?? currentPeriodEnd) : currentPeriodEnd;
  const periodDate = effectiveEnd ? formatDate(effectiveEnd) : null;
  const remaining = isTrial ? (trialDaysRemaining ?? (effectiveEnd ? daysLeft(effectiveEnd) : null)) : currentPeriodEnd ? daysLeft(currentPeriodEnd) : null;

  return (
    <div style={styles.subWrap}>
      <div style={styles.subHero}>
        <span style={styles.subHeroGlow} aria-hidden="true" />

        <div style={styles.subHeroTop}>
          <div>
            <p style={styles.subEyebrow}>Current plan</p>
            <h2 style={styles.subPlanName}>{productName || "HireDue Pro"}</h2>
          </div>
          <span style={{ ...styles.subStatusPill, backgroundColor: statusInfo.bg, color: statusInfo.color }}>
            <span style={{ ...styles.subStatusDot, backgroundColor: statusInfo.color }} />
            {statusInfo.label}
          </span>
        </div>

        <hr style={styles.subDivider} />

        <div style={styles.subMetaGrid}>
          <div style={styles.subMetaItem}>
            <span style={styles.subMetaLabel}>
              <Calendar size={14} aria-hidden="true" />
              {isTrial ? "Trial ends" : isCancelling ? "Access ends" : "Renews on"}
            </span>
            <span style={styles.subMetaValue}>{periodDate || "—"}</span>
            {remaining != null && <span style={styles.subMetaSub}>{remaining === 0 ? "Today" : `${remaining} day${remaining === 1 ? "" : "s"} remaining`}</span>}
          </div>
          <div style={styles.subMetaItem}>
            <span style={styles.subMetaLabel}>
              <CreditCard size={14} aria-hidden="true" />
              Billing
            </span>
            <span style={styles.subMetaValue}>{isTrial ? "No card required" : isCancelling ? "Auto-renew off" : "Auto-renew on"}</span>
            <span style={styles.subMetaSub}>{isTrial ? "You won't be charged during the trial" : "Managed on your account page"}</span>
          </div>
        </div>

        {isCancelling && !isTrial && (
          <div style={styles.subCancelBanner}>
            <TriangleAlert size={18} style={{ flexShrink: 0, marginTop: "0.125rem" }} aria-hidden="true" />
            <span>Your subscription is set to cancel. You&apos;ll keep Pro access until {periodDate || "the end of your billing period"}.</span>
          </div>
        )}

        <div style={styles.subManageRow}>
          <a href={accountUrl} style={{ ...styles.subManageBtn, textDecoration: "none" }}>
            {isTrial ? (
              <>
                Upgrade to Pro
                <ArrowRight size={16} aria-hidden="true" />
              </>
            ) : (
              <>
                Manage Subscription
                <ExternalLink size={16} aria-hidden="true" />
              </>
            )}
          </a>
        </div>
      </div>

      {features.length > 0 && (
        <div style={styles.subFeaturesCard}>
          <h3 style={styles.subFeaturesTitle}>Your plan includes</h3>
          <div style={styles.subFeaturesGrid}>
            {features.map((feature) => (
              <div key={feature} style={styles.subFeatureItem}>
                <span style={styles.subFeatureIcon}>
                  <Check size={14} strokeWidth={3} aria-hidden="true" />
                </span>
                <span>{FEATURE_LABELS[feature] || prettifyFeature(feature)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function SubscriptionPanel() {
  return (
    <>
      <Plan />
      <ReleaseCard />
    </>
  );
}
