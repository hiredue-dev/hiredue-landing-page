"use client";

// Every resume tailored so far, manual or sent by an automation, newest first, searchable by company or role (desktop TailorResumePage/TailoredHistory). A click shows it in the summary above; the arrow (or a double click) opens its review.
import { useMemo, useState } from "react";
import { ChevronRight, FileText, Search, X } from "lucide-react";
import Tabs from "./Tabs.jsx";
import Button from "../../desktop/components/ui/Button.jsx";
import { RESUME_FILTERS, filterResumes } from "../../rules.js";

// Where a tailored resume came from, in the desktop's words: made on the Tailor Resume page, or tailored on its own for an automated send.
const SOURCES = {
  manual: "Manual",
  developer_preview: "Manual",
  gmail: "Email",
  linkedin_message: "LinkedIn message",
  ats_apply: "Company site",
};

export const when = (date) => new Date(date).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

function Row({ item, selected, onSelect, onOpen }) {
  const coverage = item.coverage?.total ? item.coverage : null;
  return (
    <li>
      <div
        role="button"
        tabIndex={0}
        aria-pressed={selected}
        onClick={() => onSelect(item.id)}
        onDoubleClick={() => onOpen(item.id)}
        onKeyDown={(e) => { if (e.key === "Enter") onOpen(item.id); else if (e.key === " ") { e.preventDefault(); onSelect(item.id); } }}
        className={`group flex cursor-pointer items-center gap-3 px-5 py-3 outline-none transition-colors duration-150 focus-visible:bg-slate-50 ${selected ? "bg-slate-100/80" : "hover:bg-slate-50"}`}
      >
        <div className="min-w-0 flex-1">
          <p className={`m-0 truncate !whitespace-nowrap text-sm font-medium ${item.job ? "text-slate-900" : "text-slate-500"}`}>
            {item.job?.company || item.job?.title || "Job not saved"}
            {item.job?.company && item.job?.title ? <span className="font-normal text-slate-500"> · {item.job.title}</span> : null}
          </p>
          <p className="m-0 mt-0.5 truncate !whitespace-nowrap text-xs text-slate-500">
            {item.subject ? `For ${item.subject}` : "For you"} · {SOURCES[item.channel] ?? item.channel} · {when(item.createdAt)}
          </p>
        </div>
        {coverage ? (
          <span className="shrink-0 text-xs tabular-nums text-slate-500" title={`${coverage.before} of ${coverage.total} job keywords before, ${coverage.after} after`}>
            <span className="font-semibold text-emerald-600">+{Math.max(0, coverage.after - coverage.before)}</span> keywords
          </span>
        ) : null}
        <button
          type="button"
          aria-label="Open review"
          onClick={(e) => { e.stopPropagation(); onOpen(item.id); }}
          className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-md border-0 bg-transparent text-slate-400 transition-colors hover:bg-[var(--hd-white)] hover:text-slate-900"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
    </li>
  );
}

// Placeholder rows shaped like the real ones, so the panel does not jump when the history arrives.
function Skeleton() {
  return (
    <ul className="m-0 list-none p-0" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <li key={i} className="flex items-center gap-3 px-5 py-3.5">
          <div className="flex flex-1 flex-col gap-2">
            <span className="h-3 w-3/5 animate-pulse rounded-md bg-slate-100" />
            <span className="h-2.5 w-2/5 animate-pulse rounded-md bg-slate-100" />
          </div>
          <span className="h-2.5 w-16 animate-pulse rounded-md bg-slate-100" />
        </li>
      ))}
    </ul>
  );
}

/** @param {{items: object[]|null, error: string|null, onRetry: () => void, selectedId: string|null, onSelect: (id: string) => void, onOpen: (id: string) => void}} props  items is null until the history loads */
const TailoredHistory = ({ items, error, onRetry, selectedId, onSelect, onOpen }) => {
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const shown = useMemo(() => filterResumes(items || [], { query, filter }), [items, query, filter]);

  return (
    <section aria-label="Tailored resumes" className="flex min-h-[240px] flex-1 flex-col overflow-hidden rounded-lg border border-[var(--color-border-default,#e5e7eb)] bg-[var(--hd-white)]">
      <div className="px-5 pt-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="m-0 text-base font-semibold text-slate-900">Tailored resumes</h2>
          {items?.length ? <span className="text-xs tabular-nums text-slate-500">{items.length}</span> : null}
        </div>
        <label className="mt-3 flex h-9 items-center gap-2 rounded-lg border border-[var(--color-border-default,#e5e7eb)] bg-[var(--hd-white)] px-3 transition-[border-color,box-shadow] duration-150 focus-within:border-slate-400 focus-within:shadow-[0_0_0_3px_rgba(15,23,42,0.06)]">
          <Search className="size-4 shrink-0 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a company or role"
            aria-label="Search tailored resumes"
            className="h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-sm text-slate-900 outline-none placeholder:text-slate-400 [&::-webkit-search-cancel-button]:hidden"
          />
          {query ? (
            <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className="grid size-5 cursor-pointer place-items-center rounded-md border-0 bg-transparent text-slate-400 hover:text-slate-900">
              <X className="size-3.5" />
            </button>
          ) : null}
        </label>
        <Tabs.Root value={filter} onValueChange={setFilter} className="mt-1 gap-0">
          <Tabs.List className="!gap-4">
            {RESUME_FILTERS.map((f) => (
              <Tabs.Tab key={f} value={f} className="py-2.5 !text-sm">{f}</Tabs.Tab>
            ))}
            <Tabs.Indicator />
          </Tabs.List>
        </Tabs.Root>
      </div>

      <div className="glassy-scrollbar min-h-0 flex-1 overflow-y-auto">
        {error ? (
          <div role="alert" className="flex h-full flex-col items-center justify-center gap-2 px-8 py-10 text-center">
            <p className="m-0 text-sm font-medium text-red-700">Couldn&apos;t load your tailored resumes</p>
            <p className="m-0 max-w-[260px] text-sm leading-relaxed text-slate-500">{error}</p>
            <Button variant="outline" size="sm" onClick={onRetry}>Try again</Button>
          </div>
        ) : !items ? (
          <Skeleton />
        ) : shown.length ? (
          <ul className="m-0 list-none divide-y divide-slate-100 p-0">
            {shown.map((item) => <Row key={item.id} item={item} selected={selectedId === item.id} onSelect={onSelect} onOpen={onOpen} />)}
          </ul>
        ) : query.trim() ? (
          <div className="flex h-full flex-col items-center justify-center gap-1.5 px-8 py-10 text-center">
            <Search className="mb-1 size-5 text-slate-400" />
            <p className="m-0 text-sm font-medium text-slate-900">Nothing tailored for &quot;{query.trim()}&quot;</p>
            <p className="m-0 max-w-[260px] text-sm leading-relaxed text-slate-500">No resume has been tailored or sent for that company or role yet.</p>
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-1.5 px-8 py-10 text-center">
            <FileText className="mb-1 size-5 text-slate-400" />
            <p className="m-0 text-sm font-medium text-slate-900">{filter === "Automatic" ? "No automatic tailoring yet" : "Nothing tailored yet"}</p>
            <p className="m-0 max-w-[260px] text-sm leading-relaxed text-slate-500">
              {filter === "Automatic"
                ? "Switch on \"Tailor every application\" in the desktop app and every resume an automation sends is tailored first and kept here."
                : "Tailor a resume in the desktop app. Each one is kept here to look back on."}
            </p>
          </div>
        )}
      </div>
    </section>
  );
};

export default TailoredHistory;
