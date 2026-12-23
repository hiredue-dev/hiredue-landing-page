"use client";

// Review of one tailored resume (desktop components/ResumeReview), read-only: how it covers the job's keywords, what changed one resume section at a time, and where it was sent. The rendered resume, downloads, retailoring and the refine chat stay in the desktop app.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronRight, X } from "lucide-react";
import Button from "../../desktop/components/ui/Button.jsx";
import Tabs from "./Tabs.jsx";
import { useResource } from "../../hooks/useResource.js";
import { getResume } from "../../services/dashboardService.js";
import { RESUME_CHANNEL_LABELS, capitalize } from "../../rules.js";
import { when } from "./TailoredHistory.jsx";

// The desktop's review styles, without the resume page, legend and refine box the web leaves out; the right column holds where the resume was sent instead.
const CSS = `
.rrev-overlay { position: fixed; inset: 0; z-index: 60; display: flex; flex-direction: column; background: var(--hd-slate-50); color: var(--hd-gray-900); font-size: var(--text-base); }
.rrev-overlay[data-contained="true"] { position: absolute; }
.rrev-bar { display: flex; align-items: center; gap: 8px; padding: 12px 20px; border-bottom: 1px solid var(--hd-gray-200); background: var(--hd-white); }
.rrev-heading { min-width: 0; flex: 1; }
.rrev-title { margin: 0; font-size: var(--text-lg); font-weight: 600; letter-spacing: -0.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rrev-sub { margin: 2px 0 0; font-size: var(--text-sm); color: var(--hd-gray-500); font-variant-numeric: tabular-nums; }
.rrev-icon-btn { border: 0; background: transparent; cursor: pointer; color: var(--hd-gray-500); width: 32px; height: 32px; border-radius: var(--radius-md); display: grid; place-items: center; transition: background-color 150ms, color 150ms; }
.rrev-icon-btn:hover { background: var(--hd-slate-100); color: var(--hd-gray-900); }
.rrev-body { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: 20px; padding: 20px; }
.rrev-left { position: relative; min-height: 0; }
.rrev-left-scroll { height: 100%; overflow-y: auto; display: flex; flex-direction: column; gap: 16px; box-sizing: border-box; scrollbar-width: thin; }
.rrev-banner { margin: 0; border: 1px solid var(--hd-amber-200); background: var(--hd-amber-50); color: var(--hd-amber-800); border-radius: var(--radius-lg); padding: 10px 14px; font-size: var(--text-sm); }
.rrev-card { background: var(--hd-white); border: 1px solid var(--hd-gray-200); border-radius: var(--radius-lg); overflow: hidden; flex-shrink: 0; }
.rrev-card-head { padding: 16px 20px 0; }
.rrev-card-head h2 { margin: 0; font-size: var(--text-base); font-weight: 600; }
.rrev-card .ui-tabs { gap: 0; }
.rrev-card .ui-tabs__list { gap: 20px; margin-top: 4px; }
.rrev-card .ui-tabs__tab { font-size: var(--text-sm); padding: 10px 0; }
.rrev-count { font-size: var(--text-xs); font-weight: 500; color: var(--hd-gray-400); font-variant-numeric: tabular-nums; }
.rrev-card-body { padding: 8px 12px 12px; }
.rrev-empty { margin: 0; padding: 24px 8px; font-size: var(--text-sm); color: var(--hd-gray-500); text-align: center; }

.rrev-toggle + .rrev-toggle { margin-top: 2px; }
.rrev-toggle-head { width: 100%; display: flex; align-items: center; gap: 8px; padding: 8px; border: 0; background: transparent; border-radius: var(--radius-md); cursor: pointer; text-align: left; font: inherit; color: inherit; transition: background-color 150ms; }
.rrev-toggle-head:hover { background: var(--hd-slate-50); }
.rrev-chevron { flex-shrink: 0; color: var(--hd-gray-400); transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1); }
.rrev-toggle[data-open="true"] > .rrev-toggle-head .rrev-chevron { transform: rotate(90deg); }
.rrev-toggle-title { font-size: var(--text-base); font-weight: 600; }
.rrev-toggle-meta { font-size: var(--text-sm); color: var(--hd-gray-500); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rrev-toggle-head .rrev-count { margin-left: auto; padding-left: 8px; flex-shrink: 0; }
.rrev-collapse { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 200ms cubic-bezier(0.22, 1, 0.36, 1); }
.rrev-collapse[data-open="true"] { grid-template-rows: 1fr; }
.rrev-collapse > div { overflow: hidden; min-height: 0; }
.rrev-toggle-body { padding: 2px 0 8px 30px; display: flex; flex-direction: column; gap: 2px; }

.rrev-item { border-radius: var(--radius-md); transition: background-color 150ms; }
.rrev-item:hover, .rrev-item[data-open="true"] { background: var(--hd-slate-50); }
.rrev-item-head { width: 100%; display: flex; align-items: flex-start; gap: 10px; padding: 8px 10px; border: 0; background: transparent; cursor: pointer; text-align: left; font: inherit; color: inherit; }
.rrev-item-text { flex: 1; min-width: 0; margin: 0; font-size: var(--text-base); line-height: 1.6; color: var(--hd-gray-800); }
.rrev-item-head .rrev-chevron { margin-top: 4px; }
.rrev-item[data-open="true"] > .rrev-item-head .rrev-chevron { transform: rotate(90deg); }
.rrev-mark { background: var(--hd-green-100); color: var(--hd-green-900); border-radius: 3px; padding: 0 1px; }
.rrev-gone { color: var(--hd-gray-400); text-decoration: line-through; text-decoration-color: var(--hd-gray-300); }
.rrev-detail { padding: 0 10px 12px; display: flex; flex-direction: column; gap: 10px; }
.rrev-detail-label { display: block; font-size: var(--text-xs); font-weight: 500; color: var(--hd-gray-500); margin-bottom: 2px; }
.rrev-detail p { margin: 0; font-size: var(--text-sm); line-height: 1.55; color: var(--hd-gray-600); }
.rrev-skill { display: inline-flex; align-items: center; font-size: var(--text-sm); font-weight: 500; color: var(--hd-green-900); background: var(--hd-green-100); border-radius: var(--radius-md); padding: 2px 8px; }

.rrev-score { padding: 4px 8px 12px; }
.rrev-score-num { font-size: var(--text-2xl); font-weight: 700; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
.rrev-score-of { font-size: var(--text-base); color: var(--hd-gray-500); margin-left: 6px; }
.rrev-score p { margin: 4px 0 10px; font-size: var(--text-sm); color: var(--hd-gray-500); }
.rrev-meter { display: flex; height: 6px; border-radius: 9999px; overflow: hidden; background: var(--hd-slate-100); }
.rrev-meter span { display: block; height: 100%; }
.rrev-chips { display: flex; flex-wrap: wrap; gap: 6px; padding: 2px 0 6px; }
.rrev-chip { font-size: var(--text-xs); font-weight: 500; padding: 3px 9px; border-radius: 9999px; background: var(--hd-slate-100); color: var(--hd-gray-700); }
.rrev-skipped { margin: 0; padding: 0 0 6px 16px; font-size: var(--text-sm); line-height: 1.55; color: var(--hd-gray-600); display: flex; flex-direction: column; gap: 4px; }

.rrev-sends { list-style: none; margin: 0; padding: 0 8px; display: flex; flex-direction: column; }
.rrev-send-row { display: flex; align-items: center; gap: 12px; padding: 10px 0; font-size: var(--text-sm); color: var(--hd-gray-800); }
.rrev-send-row + .rrev-send-row { border-top: 1px solid var(--hd-gray-100); }
.rrev-send-when { margin-left: auto; color: var(--hd-gray-500); font-variant-numeric: tabular-nums; white-space: nowrap; }
.rrev-note { margin: 0; padding: 0 20px 16px; font-size: var(--text-sm); color: var(--hd-gray-500); }
`;

// Height animates through a 0fr to 1fr grid row, so a group opens to its real height without measuring it.
function Collapse({ open, children }) {
  return <div className="rrev-collapse" data-open={open}><div>{children}</div></div>;
}

function Toggle({ title, meta, count, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rrev-toggle" data-open={open}>
      <button type="button" className="rrev-toggle-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <ChevronRight size={16} className="rrev-chevron" />
        <span className="rrev-toggle-title">{title}</span>
        {meta ? <span className="rrev-toggle-meta">{meta}</span> : null}
        {count != null ? <span className="rrev-count">{count}</span> : null}
      </button>
      <Collapse open={open}><div className="rrev-toggle-body">{children}</div></Collapse>
    </div>
  );
}

// One change: the result stays on screen, and what it was and why it changed open on a click, so the list reads as the new resume rather than a wall of reasons.
function Item({ children, before, reason }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rrev-item" data-open={open}>
      <button type="button" className="rrev-item-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <div className="rrev-item-text">{children}</div>
        <ChevronRight size={14} className="rrev-chevron" />
      </button>
      <Collapse open={open}>
        <div className="rrev-detail">
          {before ? <div><span className="rrev-detail-label">Before</span><p>{before}</p></div> : null}
          {reason ? <div><span className="rrev-detail-label">Why</span><p>{reason}</p></div> : null}
        </div>
      </Collapse>
    </div>
  );
}

// A reworded line as it now reads, with the added words marked; and the old line with the removed words struck. Changes stored before diffs were kept have no word runs and show whole lines.
const newLine = (change) => (change.diff?.inline
  ? change.diff.inline.filter((p) => p.op !== "del").map((p, i) => (p.op === "add" ? <mark key={i} className="rrev-mark">{p.text}</mark> : <span key={i}>{p.text}</span>))
  : change.after);
const oldLine = (change) => (change.diff?.inline
  ? change.diff.inline.filter((p) => p.op !== "add").map((p, i) => (p.op === "del" ? <span key={i} className="rrev-gone">{p.text}</span> : <span key={i}>{p.text}</span>))
  : change.before);

// "Amazon · Software Development Engineer · bullet 4" read back into its entry, role and bullet number, so rows can be grouped by the role they sit under and kept in resume order.
function placeOf(where) {
  const parts = String(where ?? "").split(" · ");
  const bullet = Number((parts[parts.length - 1].match(/^bullet (\d+)$/) || [])[1] ?? 0);
  if (bullet) parts.pop();
  return { entry: parts[0], role: parts.slice(1).join(" · "), bullet };
}

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

// Experience, projects or the summary: one toggle per role or project in the order they appear on the resume, its reworded bullets inside by number.
function BulletChanges({ changes }) {
  const entries = [];
  for (const change of changes) {
    const place = placeOf(change.where);
    let entry = entries.find((e) => e.name === place.entry);
    if (!entry) entries.push((entry = { name: place.entry, role: place.role, rows: [] }));
    entry.rows.push({ change, bullet: place.bullet });
  }
  return entries.map((entry, i) => (
    <Toggle key={entry.name} title={entry.name} meta={entry.role} count={plural(entry.rows.length, "change")} defaultOpen={i === 0}>
      {entry.rows.sort((a, b) => a.bullet - b.bullet).map(({ change }, j) => (
        <Item key={j} before={change.before ? oldLine(change) : null} reason={change.reason}>{newLine(change)}</Item>
      ))}
    </Toggle>
  ));
}

// Skills: one toggle per category, the added skills and any new order inside it.
function SkillChanges({ changes }) {
  const categoryOf = (c) => String(c.where ?? "").split(" · ")[1] ?? "Skills";
  const categories = [...new Set(changes.map(categoryOf))];
  return categories.map((category, i) => {
    const mine = changes.filter((c) => categoryOf(c) === category);
    const added = mine.filter((c) => c.kind === "added");
    const reordered = mine.filter((c) => c.kind === "reordered");
    const count = [added.length && `${added.length} added`, reordered.length && "reordered"].filter(Boolean).join(" · ");
    return (
      <Toggle key={category} title={category} count={count} defaultOpen={i === 0}>
        {added.map((change, j) => <Item key={`a${j}`} reason={change.reason}><span className="rrev-skill">+ {change.after}</span></Item>)}
        {reordered.map((change, j) => <Item key={`o${j}`} before={change.before} reason={change.reason}>New order: {change.after}</Item>)}
      </Toggle>
    );
  });
}

const SECTIONS = [
  { key: "Summary", label: "Summary" },
  { key: "Experience", label: "Experience" },
  { key: "Projects", label: "Projects" },
  { key: "Technical Skills", label: "Skills" },
];

function ChangesCard({ changes }) {
  const present = SECTIONS.filter((s) => changes.some((c) => c.section === s.key));
  const [tab, setTab] = useState(present[0]?.key);
  const shown = changes.filter((c) => c.section === tab);
  return (
    <section className="rrev-card" aria-label="What changed">
      <div className="rrev-card-head">
        <h2>What changed</h2>
        {present.length ? (
          <Tabs.Root value={tab} onValueChange={setTab}>
            <Tabs.List>
              {present.map((s) => <Tabs.Tab key={s.key} value={s.key}>{s.label} <span className="rrev-count">{changes.filter((c) => c.section === s.key).length}</span></Tabs.Tab>)}
              <Tabs.Indicator />
            </Tabs.List>
          </Tabs.Root>
        ) : null}
      </div>
      <div className="rrev-card-body">
        {!present.length ? <p className="rrev-empty">Nothing on the resume was changed.</p> : tab === "Technical Skills" ? <SkillChanges changes={shown} /> : <BulletChanges changes={shown} />}
      </div>
    </section>
  );
}

// How the resume covers the job's keywords: the headline count and the job's keyword list, and what the tailoring was not allowed to do. The web keeps the counts but not which keyword was added or is missing.
function HighlightsCard({ coverage, keywords, refused }) {
  const total = coverage?.total ?? 0;
  if (!total) return null;
  const { before, after } = coverage;
  return (
    <section className="rrev-card" aria-label="Job keywords">
      <div className="rrev-card-head"><h2>Job keywords</h2></div>
      <div className="rrev-card-body">
        <div className="rrev-score">
          <span className="rrev-score-num">{after}</span><span className="rrev-score-of">of {total} on the tailored resume</span>
          <p>Up from {before} on the original.</p>
          <div className="rrev-meter" aria-hidden="true">
            <span style={{ width: `${(before / total) * 100}%`, background: "var(--hd-slate-300)" }} />
            <span style={{ width: `${(Math.max(0, after - before) / total) * 100}%`, background: "#22c55e" }} />
          </div>
        </div>
        {keywords.length ? (
          <Toggle title="The job's keywords" count={keywords.length} defaultOpen>
            <div className="rrev-chips">{keywords.map((term) => <span key={term} className="rrev-chip">{term}</span>)}</div>
          </Toggle>
        ) : null}
        {refused.length ? (
          <Toggle title="Suggestions left out" count={refused.length}>
            <ul className="rrev-skipped">{refused.map((r, i) => <li key={i}>{r?.reason ?? String(r)}</li>)}</ul>
          </Toggle>
        ) : null}
      </div>
    </section>
  );
}

// Every send that carried this resume, newest first, as the backend recorded it.
function SentCard({ sends }) {
  return (
    <section className="rrev-card" aria-label="Sent">
      <div className="rrev-card-head"><h2>Sent</h2></div>
      <div className="rrev-card-body">
        {sends.length ? (
          <ul className="rrev-sends">
            {sends.map((s) => (
              <li key={s.id} className="rrev-send-row">
                <span>{RESUME_CHANNEL_LABELS[s.channel] || s.channel}</span>
                <span className="rrev-count">{capitalize(s.actionOutcome)}</span>
                <span className="rrev-send-when">{when(s.createdAt)}</span>
              </li>
            ))}
          </ul>
        ) : <p className="rrev-empty">Not sent anywhere yet.</p>}
      </div>
      <p className="rrev-note">The resume itself, its PDF, retailoring and refining open in the desktop app.</p>
    </section>
  );
}

/** @param {{variantId: string, onClose: () => void}} props */
const ResumeReview = ({ variantId, onClose }) => {
  const { data: r, error, loading, reload } = useResource(`resume:${variantId}`, () => getResume(variantId), { refreshMs: 0 });
  const [host, setHost] = useState(null);

  // Drawn over the main area beside the sidebar, like the desktop; the full window only when the shell is not there.
  useEffect(() => {
    setHost(document.querySelector('[data-slot="sidebar-inset"]') ?? document.body);
  }, []);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!host) return null;

  const job = r?.job ?? null;
  const heading = r ? (job ? [job.title, job.company].filter(Boolean).join(" · ") || "Pasted job" : "Tailored resume") : "Tailored resume";
  const changes = r?.changes ?? [];
  const summary = r ? [
    plural(changes.length, "change"),
    r.coverage?.total ? `${r.coverage.before} → ${r.coverage.after} of ${r.coverage.total} keywords` : null,
    r.subject ? `For ${r.subject}` : null,
    r.createdAt ? when(r.createdAt) : null,
  ].filter(Boolean).join(" · ") : "";

  return createPortal(
    <div className="rrev-overlay" data-contained={host !== document.body ? "true" : "false"} role="dialog" aria-label="Resume review">
      <style>{CSS}</style>
      <div className="rrev-bar">
        <div className="rrev-heading">
          <p className="rrev-title" title={heading}>{heading}</p>
          {summary ? <p className="rrev-sub">{summary}</p> : null}
        </div>
        <button type="button" className="rrev-icon-btn" aria-label="Close review" onClick={onClose}><X size={18} /></button>
      </div>

      {loading ? (
        <div className="rrev-body" aria-hidden="true">
          <div className="hd-skeleton" style={{ borderRadius: "var(--radius-lg)" }} />
          <div className="hd-skeleton" style={{ borderRadius: "var(--radius-lg)" }} />
        </div>
      ) : error ? (
        <div className="rrev-body" style={{ gridTemplateColumns: "minmax(0, 1fr)", alignContent: "start" }}>
          <div role="alert" className="rrev-banner" style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ flex: 1 }}>Couldn&apos;t open that resume: {error}</span>
            <Button variant="outline" size="sm" onClick={reload}>Try again</Button>
          </div>
        </div>
      ) : !r ? (
        <div className="rrev-body" style={{ gridTemplateColumns: "minmax(0, 1fr)", alignContent: "start" }}>
          <p className="rrev-banner">That resume isn&apos;t on your account. It may have been removed.</p>
        </div>
      ) : (
        <div className="rrev-body">
          <div className="rrev-left">
            <div className="rrev-left-scroll">
              <HighlightsCard coverage={r.coverage} keywords={r.keywords ?? []} refused={r.refused ?? []} />
              <ChangesCard key={r.id} changes={changes} />
            </div>
          </div>
          <div className="rrev-left">
            <div className="rrev-left-scroll">
              <SentCard sends={r.sends ?? []} />
            </div>
          </div>
        </div>
      )}
    </div>,
    host,
  );
};

export default ResumeReview;
