"use client";

// Slide-over detail for one outreach card (desktop OutreachPage/OutreachDetails): the opening, the person, the drafted message, the resume and the timeline. Read-only.
import { DollarSign, ExternalLink, MapPin, X } from "lucide-react";
import { useResource } from "../../hooks/useResource.js";
import { getJob } from "../../services/dashboardService.js";
import ResumeSent, { historyOf } from "../../desktop/components/ResumeSent.jsx";

const s = {
  backdrop: {
    position: 'fixed', inset: 0, background: 'color-mix(in srgb, var(--hd-slate-900) 45%, transparent)',
    zIndex: 60, display: 'flex', justifyContent: 'flex-end',
  },
  panel: {
    width: 'min(34rem, 100%)', height: '100%', background: 'var(--hd-white)',
    display: 'flex', flexDirection: 'column', boxShadow: '-8px 0 30px rgba(15, 23, 42, 0.18)',
  },
  header: {
    padding: '1.4rem 1.6rem 1rem', borderBottom: '1px solid var(--hd-slate-200)',
    display: 'flex', alignItems: 'flex-start', gap: '1rem',
  },
  title: { margin: 0, fontSize: '1.25rem', fontWeight: 700, color: 'var(--hd-slate-900)' },
  subtitle: { margin: '0.2rem 0 0', fontSize: '0.9rem', color: 'var(--hd-slate-500)' },
  close: {
    marginLeft: 'auto', border: 'none', background: 'transparent', cursor: 'pointer',
    color: 'var(--hd-slate-500)', padding: '0.25rem', borderRadius: 'var(--radius-md)', flexShrink: 0,
  },
  body: { flex: 1, overflowY: 'auto', padding: '1.4rem 1.6rem 2.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' },
  section: { display: 'flex', flexDirection: 'column', gap: '0.5rem' },
  sectionTitle: {
    margin: 0, fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.06em',
    textTransform: 'uppercase', color: 'var(--hd-slate-400)',
  },
  metaRow: { display: 'flex', flexWrap: 'wrap', gap: '0.5rem 1rem', fontSize: '0.9rem', color: 'var(--hd-slate-600)' },
  metaItem: { display: 'inline-flex', alignItems: 'center', gap: '0.35rem' },
  personRow: { display: 'flex', gap: '0.9rem', alignItems: 'center' },
  personName: { margin: 0, fontSize: '1rem', fontWeight: 700, color: 'var(--hd-slate-900)' },
  personHeadline: { margin: '0.15rem 0 0', fontSize: '0.85rem', color: 'var(--hd-slate-500)' },
  link: {
    display: 'inline-flex', alignItems: 'center', gap: '0.35rem',
    fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-brand-primary, var(--hd-indigo-500))', textDecoration: 'none',
    alignSelf: 'flex-start',
  },
  message: {
    whiteSpace: 'pre-wrap', fontSize: '0.9rem', lineHeight: 1.6, color: 'var(--hd-slate-900)',
    background: 'var(--hd-slate-50)', border: '1px solid var(--hd-slate-200)', borderRadius: 'var(--radius-lg)', padding: '0.9rem 1rem',
  },
  description: {
    fontSize: '0.88rem', lineHeight: 1.6, color: 'var(--hd-slate-600)',
    maxHeight: '18rem', overflowY: 'auto', whiteSpace: 'pre-wrap',
  },
  empty: { fontSize: '0.88rem', color: 'var(--hd-slate-400)', fontStyle: 'italic' },
  badge: {
    alignSelf: 'flex-start', padding: '0.25rem 0.75rem', borderRadius: '999px',
    fontSize: '0.82rem', fontWeight: 600,
  },
  timeline: { display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.85rem', color: 'var(--hd-slate-600)' },
};

const fmt = (value) => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
};

// The outreach rows carry only the job's headline fields; its description and the resume that went out come with the job itself, under the same cache key the job panel uses.
const useJobDetail = (jobId) =>
  useResource(jobId ? `job:job:${jobId}` : null, () => getJob("job", jobId), { refreshMs: 0 });

const OutreachDetails = ({ row, onClose }) => {
  const jobId = row ? row.jobId || row.job?.id || null : null;
  const detail = useJobDetail(jobId);
  if (!row) return null;

  const timeline = [
    ['Found', fmt(row.createdAt)],
    ['Invite sent', fmt(row.connectionSentAt)],
    ['Connected', fmt(row.connectedAt)],
    ['Message sent', fmt(row.messageSentAt)],
    ['Replied', fmt(row.respondedAt)],
  ].filter(([, when]) => when);

  const job = detail.data;
  const jobHistory = historyOf(job, 'job');

  return (
    <div style={s.backdrop} onClick={onClose} role="presentation">
      <div style={s.panel} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Outreach details">
        <div style={s.header}>
          <div style={{ minWidth: 0 }}>
            <h2 style={s.title}>{row.role}</h2>
            <p style={s.subtitle}>{row.company}</p>
          </div>
          <button type="button" style={s.close} onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <div style={s.body}>
          <div style={s.section}>
            <span style={{ ...s.badge, backgroundColor: row.statusBg, color: row.statusColor }}>
              {row.statusLabel}
            </span>
            <div style={s.metaRow}>
              <span style={s.metaItem}><MapPin size="0.9rem" /> {row.location}</span>
              {row.compensation && (
                <span style={s.metaItem}><DollarSign size="0.9rem" /> {row.compensation}</span>
              )}
              {row.relevanceScore != null && <span style={s.metaItem}>{row.relevanceScore}% match</span>}
            </div>
            {row.jobLink && (
              <a href={row.jobLink} target="_blank" rel="noopener noreferrer" style={s.link}>
                Open job on LinkedIn <ExternalLink size="0.8rem" />
              </a>
            )}
          </div>

          <div style={s.section}>
            <h3 style={s.sectionTitle}>Reaching out to</h3>
            {row.person ? (
              <>
                <div style={s.personRow}>
                  <div style={{ minWidth: 0 }}>
                    <p style={s.personName}>
                      {row.person.name}
                      {row.person.degree ? ` · ${row.person.degree}` : ''}
                      {row.person.isJobPoster ? ' · Job poster' : ''}
                    </p>
                    {row.person.headline && <p style={s.personHeadline}>{row.person.headline}</p>}
                  </div>
                </div>
                {row.person.group && <span style={s.empty}>Found under “{row.person.group}”</span>}
                {row.person.profileUrl && (
                  <a href={row.person.profileUrl} target="_blank" rel="noopener noreferrer" style={s.link}>
                    Open profile <ExternalLink size="0.8rem" />
                  </a>
                )}
              </>
            ) : (
              <span style={s.empty}>
                {row.lastError || 'No reachable contact was found on this job.'}
              </span>
            )}
          </div>

          <div style={s.section}>
            <h3 style={s.sectionTitle}>Message</h3>
            {row.messageBody ? (
              <div style={s.message}>{row.messageBody}</div>
            ) : (
              <span style={s.empty}>No message drafted yet.</span>
            )}
          </div>

          {jobId && (
            <div style={s.section}>
              <h3 style={s.sectionTitle}>Resume</h3>
              {/* The job, not this person: every recruiter on the job and its application share one resume. */}
              {job ? (
                <ResumeSent
                  resumesSent={job.resumesSent}
                  history={{
                    ...jobHistory,
                    sent: ['message sent', 'responded'].includes(String(row.status || '').toLowerCase()) || jobHistory.sent,
                  }}
                />
              ) : detail.error ? (
                <span style={s.empty}>Couldn&apos;t load the resume for this job. {detail.error}</span>
              ) : (
                <span style={s.empty}>Loading…</span>
              )}
            </div>
          )}

          {timeline.length > 0 && (
            <div style={s.section}>
              <h3 style={s.sectionTitle}>Timeline</h3>
              <div style={s.timeline}>
                {timeline.map(([label, when]) => (
                  <span key={label}>
                    <strong style={{ color: 'var(--hd-slate-900)' }}>{label}:</strong> {when}
                  </span>
                ))}
              </div>
            </div>
          )}

          {row.lastError && row.person && (
            <div style={s.section}>
              <h3 style={s.sectionTitle}>Last error</h3>
              <span style={s.empty}>{row.lastError}</span>
            </div>
          )}

          {job?.jobDescription && (
            <div style={s.section}>
              <h3 style={s.sectionTitle}>About the job</h3>
              <div style={s.description}>{job.jobDescription}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OutreachDetails;
