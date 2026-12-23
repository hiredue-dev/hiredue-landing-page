"use client";

// The Tailor Resume page (desktop pages/TailorResumePage), read-only: the status card, the chosen tailored resume's keywords, every resume tailored so far, and each one's review.
import { Suspense, useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ThinkingOrb } from "thinking-orbs";
import { ArrowRight } from "lucide-react";
import { useResource } from "../hooks/useResource.js";
import { getResumes } from "../services/dashboardService.js";
import { useAgent } from "../components/DashboardShell.jsx";
import { useDashboardTheme } from "../desktop/hooks/useDashboardTheme.js";
import Button from "../desktop/components/ui/Button.jsx";
import TailoredSummary from "./resumes/TailoredSummary.jsx";
import TailoredHistory from "./resumes/TailoredHistory.jsx";
import ResumeReview from "./resumes/ResumeReview.jsx";

// The desktop's "Tailor every application" switch, shown in its state and never flippable here. Null is unknown: the agent has not reported it.
function AutoTailorState({ enabled }) {
  return (
    <div className="flex shrink-0 items-center gap-3 border-l border-[var(--color-border-default,#e5e7eb)] pl-5">
      <span className="text-right">
        <span className="block text-sm font-semibold text-slate-900">Tailor every application</span>
        <span className="block text-xs text-slate-500">{enabled == null ? "Unknown until the desktop app reports it" : "Messages, emails and company-site forms"}</span>
      </span>
      {enabled != null ? (
        <span
          role="switch"
          aria-checked={enabled}
          aria-readonly="true"
          aria-label="Tailor the resume for every application"
          className={`relative inline-flex h-[1.5rem] w-[2.5rem] shrink-0 items-center rounded-full ${enabled ? "bg-[var(--hd-slate-900-strong)]" : "bg-[var(--hd-slate-300)]"}`}
        >
          <span className={`block size-[1.25rem] rounded-full bg-[var(--hd-white)] shadow-[0_1px_2px_rgba(0,0,0,0.15)] ${enabled ? "translate-x-[1.125rem]" : "translate-x-[0.125rem]"}`} />
        </span>
      ) : null}
    </div>
  );
}

// The page's status card, in the same card and orb the dashboard uses for the agent; the web never runs a tailoring, so it is always at rest.
function StatusCard({ latest, onOpenLatest, autoTailor }) {
  const theme = useDashboardTheme();
  return (
    <div className="flex items-center gap-4 rounded-lg border border-[var(--color-border-default,#e5e7eb)] bg-[var(--hd-white)] px-5 py-4">
      <ThinkingOrb state="listening" size={64} theme={theme} speed={0.3} aria-label="Tailor Resume" className="shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="m-0 truncate text-base font-semibold text-slate-900">Tailored resume for every job</p>
        <p className="m-0 mt-1 line-clamp-2 text-sm text-slate-500">Every resume tailored so far, by you or for an automation&apos;s send. Tailor a new one in the desktop app.</p>
      </div>
      {latest ? <Button variant="outline" size="sm" onClick={onOpenLatest} className="shrink-0 gap-1.5">Open review <ArrowRight className="size-4" /></Button> : null}
      <AutoTailorState enabled={autoTailor} />
    </div>
  );
}

function TailorResume() {
  const resumes = useResource("resumes", getResumes);
  const agent = useAgent();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  // The resume the summary card shows; null means the newest.
  const [selectedId, setSelectedId] = useState(null);
  const [reviewId, setReviewId] = useState(null);

  const history = resumes.data?.resumes ?? null;
  const selected = history?.find((item) => item.id === selectedId) ?? history?.[0] ?? null;
  const switchState = agent?.data?.automationSwitches?.resumeOptimization;
  const autoTailor = switchState == null ? null : !!switchState;

  // Arriving from a job's "Resume sent" section (?variant=): open that resume's review straight away, like the desktop's openVariantId.
  const openVariant = searchParams.get("variant");
  useEffect(() => {
    if (!openVariant) return;
    setReviewId(openVariant);
    setSelectedId(openVariant);
  }, [openVariant]);

  // Closing drops ?variant= so a reload does not reopen it.
  const closeReview = useCallback(() => {
    setReviewId(null);
    if (searchParams.get("variant")) router.replace(pathname, { scroll: false });
  }, [searchParams, router, pathname]);

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--hd-white)]">
      <div className="px-7 pt-6">
        <StatusCard latest={history?.[0] ?? null} onOpenLatest={() => setReviewId(history[0].id)} autoTailor={autoTailor} />
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-4 p-7 pt-5">
        {history ? <TailoredSummary item={selected} isLatest={!!selected && selected.id === history[0]?.id} onOpen={setReviewId} /> : null}
        <TailoredHistory
          items={history}
          error={history ? null : resumes.error}
          onRetry={resumes.reload}
          selectedId={selected?.id ?? null}
          onSelect={setSelectedId}
          onOpen={setReviewId}
        />
      </div>

      {reviewId ? <ResumeReview key={reviewId} variantId={reviewId} onClose={closeReview} /> : null}
    </div>
  );
}

export function ResumesView() {
  // useSearchParams needs a Suspense boundary for the page to prerender.
  return (
    <Suspense fallback={null}>
      <TailorResume />
    </Suspense>
  );
}
