"use client";

// The tailored resume chosen in the list (the newest by default), led by its job keywords (desktop TailorResumePage/TailoredSummary). The full review is one click away.
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import Button from "../../desktop/components/ui/Button.jsx";
import { useResource } from "../../hooks/useResource.js";
import { getResume } from "../../services/dashboardService.js";
import { when } from "./TailoredHistory.jsx";

// How many keywords show before the rest fold behind a button: about one line at this width, so the list below keeps its room.
const HAD_SHOWN = 6;

function Chips({ terms }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {terms.map((term) => (
        <span key={term} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">{term}</span>
      ))}
    </div>
  );
}

function Skeleton() {
  return (
    <div className="flex flex-col gap-3" aria-hidden="true">
      <div className="h-7 w-24 animate-pulse rounded-md bg-slate-100" />
      <div className="flex flex-wrap gap-1.5">{[64, 88, 56, 110, 72, 96].map((w) => <span key={w} className="h-6 animate-pulse rounded-full bg-slate-100" style={{ width: w }} />)}</div>
    </div>
  );
}

// Keyed by the resume so the folded list resets when another one is chosen.
function Keywords({ id }) {
  const { data, error, loading, reload } = useResource(`resume:${id}`, () => getResume(id), { refreshMs: 0 });
  const [showAll, setShowAll] = useState(false);

  if (loading) return <Skeleton />;
  if (error) {
    return (
      <div className="flex items-center gap-3">
        <p className="m-0 min-w-0 flex-1 text-sm text-red-700">Couldn&apos;t load this resume&apos;s keywords: {error}</p>
        <Button variant="outline" size="sm" onClick={reload}>Try again</Button>
      </div>
    );
  }
  const coverage = data?.coverage;
  if (!coverage?.total) return <p className="m-0 text-sm text-slate-500">No keyword breakdown was saved with this one. Open it to see every change.</p>;

  const terms = data.keywords ?? [];
  const shown = showAll ? terms : terms.slice(0, HAD_SHOWN);
  const added = Math.max(0, coverage.after - coverage.before);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <span className="text-2xl font-bold leading-none tracking-[-0.02em] text-emerald-600 tabular-nums">+{added}</span>
          <span className="ml-2 text-sm text-slate-500">keywords added</span>
        </div>
        <div className="w-40 text-right">
          <p className="m-0 text-xs tabular-nums text-slate-500"><span className="font-semibold text-slate-900">{coverage.after}</span> of {coverage.total} on the resume now</p>
          <div className="mt-1.5 flex h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
            <span className="h-full bg-slate-300" style={{ width: `${(coverage.before / coverage.total) * 100}%` }} />
            <span className="h-full bg-emerald-500" style={{ width: `${(added / coverage.total) * 100}%` }} />
          </div>
        </div>
      </div>

      {/* The web keeps the job's keywords but not which of them tailoring added, so they show as one list. */}
      {terms.length ? (
        <div>
          <p className="m-0 mb-2 text-xs font-medium text-slate-500">The job&apos;s keywords</p>
          <Chips terms={shown} />
          {terms.length > HAD_SHOWN ? (
            <button type="button" onClick={() => setShowAll(!showAll)} className="mt-2 cursor-pointer border-0 bg-transparent p-0 text-xs font-medium text-slate-600 hover:text-slate-900">
              {showAll ? "Show fewer" : `Show ${terms.length - HAD_SHOWN} more`}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** @param {{item: object|null, isLatest: boolean, onOpen: (id: string) => void}} props  item is a row of getResumes */
const TailoredSummary = ({ item, isLatest, onOpen }) => {
  if (!item) {
    return (
      <section aria-label="Tailored resume" className="shrink-0 rounded-lg border border-[var(--color-border-default,#e5e7eb)] bg-[var(--hd-white)] px-5 py-6">
        <p className="m-0 text-base font-semibold text-slate-900">Your tailored resumes show up here</p>
        <p className="m-0 mt-1 text-sm leading-relaxed text-slate-500">Tailor one in the desktop app and you&apos;ll see the job keywords it added, before you even open it.</p>
      </section>
    );
  }

  const job = item.job ? [item.job.title, item.job.company].filter(Boolean) : [];

  return (
    <section aria-label="Tailored resume" className="flex max-h-[50%] shrink-0 flex-col overflow-hidden rounded-lg border border-[var(--color-border-default,#e5e7eb)] bg-[var(--hd-white)]">
      <div className="flex items-start gap-3 px-5 pt-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="m-0 truncate !whitespace-nowrap text-base font-semibold text-slate-900">{job[0] || "Job not saved"}</h2>
            {isLatest ? <span className="shrink-0 rounded-full bg-[var(--hd-slate-900-strong)] px-2 py-0.5 text-2xs font-medium text-[color:var(--hd-on-strong)]">Latest</span> : null}
          </div>
          <p className="m-0 mt-0.5 truncate !whitespace-nowrap text-sm text-slate-500">
            {[job[1], item.subject ? `For ${item.subject}` : "For you", when(item.createdAt)].filter(Boolean).join(" · ")}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => onOpen(item.id)} className="shrink-0 gap-1.5">Open <ArrowRight size={14} /></Button>
      </div>

      <div className="glassy-scrollbar min-h-0 flex-1 overflow-y-auto px-5 pb-5 pt-4 [mask-image:linear-gradient(to_bottom,black_calc(100%-20px),transparent)]">
        <Keywords key={item.id} id={item.id} />
      </div>
    </section>
  );
};

export default TailoredSummary;
