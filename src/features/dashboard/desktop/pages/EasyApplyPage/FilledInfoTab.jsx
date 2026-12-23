"use client";

// What the agent filled into an application form (Easy Apply or a company site), from the job's `application` record: the outcome, each field and its answer, and the questions it could not answer. A tab of the shared job panel (desktop EasyApplyPage/FilledInfoTab).
import { CircleAlert, CircleCheck, CircleHelp, ExternalLink } from "lucide-react";
import { styles } from '../ApplicationPage/components/SidebarModal/styles.js';
import '../../components/ui/Button.css';

// Local styles for the "Filled Info" tab, kept here so the shared sidebar styles stay untouched.
const fi = {
  summaryRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    flexWrap: 'wrap',
    marginBottom: '1.25rem',
  },
  pill: (bg, color) => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.375rem',
    padding: '0.35rem 0.75rem',
    borderRadius: '999px',
    fontSize: '0.82rem',
    fontWeight: 600,
    backgroundColor: bg,
    color,
  }),
  // Both columns get a zero floor, so a long answer cannot squeeze the label to one character per line.
  fieldRow: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
    gap: '0.75rem 1rem',
    alignItems: 'start',
    padding: '0.75rem 0',
    borderBottom: '0.07325rem solid var(--color-border-default)',
  },
  // Long label or value: value goes under the label, full width.
  fieldRowStacked: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.35rem',
    padding: '0.75rem 0',
    borderBottom: '0.07325rem solid var(--color-border-default)',
  },
  fieldLabel: {
    fontSize: '0.9rem',
    color: 'var(--color-content-secondary)',
    fontWeight: 500,
    minWidth: 0,
    overflowWrap: 'anywhere',
  },
  // Some tenants put a whole policy paragraph in the question label; three lines is enough to recognise it.
  fieldLabelClamped: {
    display: '-webkit-box',
    WebkitLineClamp: 3,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
  },
  fieldValue: {
    fontSize: '0.95rem',
    color: 'var(--color-content-primary)',
    fontWeight: 600,
    textAlign: 'right',
    minWidth: 0,
    overflowWrap: 'anywhere',
    whiteSpace: 'pre-wrap',
  },
  sourceTag: {
    display: 'inline-block',
    marginTop: '0.2rem',
    fontSize: '0.68rem',
    fontWeight: 600,
    letterSpacing: '0.03em',
    textTransform: 'uppercase',
    color: 'var(--color-content-secondary)',
  },
  emptyNote: {
    color: 'var(--color-content-secondary)',
    fontSize: '0.95rem',
    lineHeight: 1.55,
  },
  bullet: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '0.5rem',
    fontSize: '0.92rem',
    lineHeight: 1.5,
    color: 'var(--color-content-secondary)',
    marginBottom: '0.4rem',
  },
};

// Past these lengths a side-by-side row gets too cramped to read, so the value moves under the label instead.
const LONG_LABEL_CHARS = 90;
const LONG_VALUE_CHARS = 40;
const CLAMP_LABEL_CHARS = 240;

const sectionSpacing = {
  borderTop: '0.07325rem solid var(--color-border-default)',
  marginTop: '1.25rem',
  paddingTop: '1.25rem',
};

/** @param {{job: {application: object|null, jobLink?: string|null}}} props  `application` is the backend's parsed attempt record, credential answers already masked */
const FilledInfoTab = ({ job }) => {
  const meta = job.application && typeof job.application === 'object' ? job.application : null;

  if (!meta) {
    return (
      <p style={fi.emptyNote}>
        No Easy Apply attempt has been recorded for this job yet. Once the auto
        apply flow runs, the answers it filled in will appear here.
      </p>
    );
  }

  // Two record shapes: the in-portal Easy Apply path always sets `success`; the offsite ATS path never does, so its own `outcome` decides.
  const succeeded = meta.via === 'offsite' ? meta.outcome === 'applied' : meta.success !== false;
  const failed = !succeeded;
  const when = meta.appliedAt || meta.attemptedAt;
  // Offsite ATS attempts store `stepLog`; the Settings "apply to this ATS job" flows store `answered`.
  const rawLog = meta.stepLog || meta.answered;
  const stepLog = Array.isArray(rawLog) ? rawLog : [];
  const unanswered = Array.isArray(meta.unanswered) ? meta.unanswered : [];

  return (
    <div>
      {/* Summary */}
      <div style={fi.summaryRow}>
        {succeeded ? (
          <span style={fi.pill('var(--hd-green-100)', 'var(--hd-green-600)')}>
            <CircleCheck size="0.9rem" /> Application submitted
          </span>
        ) : (
          <span style={fi.pill('var(--hd-red-100)', 'var(--hd-red-600)')}>
            <CircleAlert size="0.9rem" /> Attempt failed
          </span>
        )}
        {meta.dryRun && <span style={fi.pill('var(--hd-slate-200)', 'var(--hd-slate-600)')}>Dry run</span>}
        {meta.provider && (
          <span style={fi.pill('var(--hd-purple-100)', 'var(--hd-violet-600)')}>via {meta.provider}</span>
        )}
        {typeof meta.stepsCompleted === 'number' && (
          <span style={fi.pill('var(--hd-blue-50)', 'var(--hd-blue-600)')}>
            {meta.stepsCompleted} step{meta.stepsCompleted === 1 ? '' : 's'} completed
          </span>
        )}
        {when && (
          <span style={fi.pill('var(--hd-slate-100)', 'var(--hd-slate-600)')}>
            {new Date(when).toLocaleString()}
          </span>
        )}
      </div>

      {/* Auto-apply failed → offer a manual apply instead of the failure reason. */}
      {failed && job.jobLink && (
        <div style={{ marginBottom: '1.25rem' }}>
          <a
            href={job.jobLink}
            target="_blank"
            rel="noopener noreferrer"
            className="ui-button ui-button--primary ui-button--size-sm"
          >
            Apply manually <ExternalLink size={13} style={{ marginLeft: '0.35rem' }} />
          </a>
        </div>
      )}

      {/* Filled fields */}
      <h3 style={styles.sectionTitle}>
        {failed && stepLog.length > 0 ? 'Filled before it stopped' : 'Answers filled'}
      </h3>
      {stepLog.length > 0 ? (
        <div style={{ marginBottom: '1.25rem' }}>
          {stepLog.map((entry, idx) => {
            const label = String(entry.label || entry.field || 'Field');
            const value = String(entry.value ?? '—');
            const stacked = label.length > LONG_LABEL_CHARS || value.length > LONG_VALUE_CHARS;
            const clampLabel = label.length > CLAMP_LABEL_CHARS;
            return (
              <div key={idx} style={stacked ? fi.fieldRowStacked : fi.fieldRow}>
                <div style={fi.fieldLabel}>
                  <span style={clampLabel ? fi.fieldLabelClamped : undefined} title={clampLabel ? label : undefined}>
                    {label}
                  </span>
                  {entry.source && <span style={fi.sourceTag}> · {entry.source}</span>}
                </div>
                <div style={stacked ? { ...fi.fieldValue, textAlign: 'left' } : fi.fieldValue}>{value}</div>
              </div>
            );
          })}
        </div>
      ) : (
        <p style={{ ...fi.emptyNote, marginBottom: '1.25rem' }}>
          No individual answers were recorded for this attempt.
        </p>
      )}

      {/* Unanswered */}
      {unanswered.length > 0 && (
        <div style={sectionSpacing}>
          <h3 style={styles.sectionTitle}>Couldn&apos;t answer</h3>
          {unanswered.map((u, idx) => (
            <div key={idx} style={fi.bullet}>
              <CircleHelp size="0.95rem" style={{ color: 'var(--hd-yellow-600)', flexShrink: 0, marginTop: '0.15rem' }} />
              <span>
                {typeof u === 'string' ? u : u?.field || u?.label || 'Unknown field'}
                {u?.type ? ` (${u.type})` : ''}
                {u?.error ? ` — ${u.error}` : ''}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default FilledInfoTab;
