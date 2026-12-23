"use client";

// One LinkedIn post in the list: the opening on the left, who posted it on the right (desktop ApplicationPage/components/JobCard). Ported verbatim.
import { useState } from 'react';
import { ArrowRight, Briefcase, MapPin } from "lucide-react";

// Split list item: everything about the opening on the left, and the person who
// posted it on a panel down the right — where a job board would normally put a
// match score. Monochrome panel rather than an accent colour, to stay with the
// rest of the app.

const getMatchBadgeStyle = (matchPercentage = 0) => {
  if (matchPercentage >= 80) {
    return { color: 'var(--hd-emerald-800)', backgroundColor: 'var(--hd-emerald-100)', border: '1px solid var(--hd-emerald-300)' };
  }
  if (matchPercentage >= 60) {
    return { color: 'var(--hd-amber-800)', backgroundColor: 'var(--hd-amber-100)', border: '1px solid var(--hd-amber-300)' };
  }
  return { color: 'var(--hd-red-800)', backgroundColor: 'var(--hd-red-100)', border: '1px solid var(--hd-red-300)' };
};

const getInitials = (name = '') => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
};

// connectionStatus is written by the LinkedIn connection flows as one of
// "connected" | "pending" | "not connected".
// Literal colours, not --hd-* tokens: the panel is dark in both themes, and the
// 300 tokens flip to deep tints in dark mode, which vanished against it.
const CONNECTION_LABELS = {
  connected: { text: 'Connected', tint: { backgroundColor: 'rgba(74, 222, 128, 0.18)', color: '#86efac' } },
  pending: { text: 'Invite sent', tint: { backgroundColor: 'rgba(251, 191, 36, 0.18)', color: '#fcd34d' } },
  'not connected': { text: 'Not connected', tint: { backgroundColor: 'rgba(148, 163, 184, 0.2)', color: '#cbd5e1' } },
};

const s = {
  card: {
    display: 'flex',
    alignItems: 'stretch',
    overflow: 'hidden',
    cursor: 'pointer',
    flexShrink: 0,
  },

  // ── Left: the opening ──
  main: {
    flex: 1,
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '0.9rem',
    padding: '1.35rem 1.6rem',
  },
  headerRow: { display: 'flex', alignItems: 'flex-start', gap: '0.95rem', minWidth: 0 },
  logo: {
    width: '3.2rem',
    height: '3.2rem',
    flexShrink: 0,
    borderRadius: 'var(--radius-lg)',
    border: '0.07325rem solid var(--hd-gray-200)',
    backgroundColor: 'var(--hd-white)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.2rem',
    fontWeight: 800,
    color: 'var(--hd-slate-900)',
  },
  title: {
    margin: 0,
    fontSize: '1.35rem',
    fontWeight: 700,
    color: 'var(--hd-slate-900)',
    letterSpacing: '-0.01em',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  subtitle: {
    marginTop: '0.2rem',
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    fontSize: '0.95rem',
    color: 'var(--hd-slate-500)',
    minWidth: 0,
  },
  subtitleCompany: {
    fontWeight: 600,
    color: 'var(--hd-slate-700)',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },

  metaRow: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '0.5rem 0.85rem',
    fontSize: '0.92rem',
    color: 'var(--hd-slate-600)',
  },
  metaItem: { display: 'inline-flex', alignItems: 'center', gap: '0.35rem', whiteSpace: 'nowrap' },
  metaDot: { color: '#cbd5e1' },

  badgeRow: { display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' },
  statusBadge: {
    padding: '0.25rem 0.75rem',
    borderRadius: '999px',
    fontSize: '0.85rem',
    fontWeight: 600,
    whiteSpace: 'nowrap',
  },
  matchBadge: {
    padding: '0.22rem 0.7rem',
    borderRadius: '999px',
    fontSize: '0.85rem',
    fontWeight: 700,
    whiteSpace: 'nowrap',
  },

  footer: {
    marginTop: '0.15rem',
    paddingTop: '0.85rem',
    borderTop: '0.07325rem solid var(--hd-slate-100)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: '1rem',
  },
  // Sits where the "Sourced from" tag used to, and borrows its pill shape so
  // the footer keeps the same visual weight.
  viewDetails: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.4rem',
    padding: '0.32rem 0.85rem',
    borderRadius: '999px',
    border: '0.07325rem solid var(--hd-slate-200)',
    backgroundColor: 'var(--hd-white)',
    fontSize: '0.85rem',
    fontWeight: 700,
    color: 'var(--color-brand-primary, var(--hd-indigo-500))',
    whiteSpace: 'nowrap',
  },

  // ── Right: who posted it ──
  panel: {
    width: '15rem',
    flexShrink: 0,
    margin: '0.55rem',
    borderRadius: 'var(--radius-lg)',
    background: '#1e293b',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    padding: '1.25rem 1rem',
    textAlign: 'center',
    minWidth: 0,
  },
  panelLabel: {
    fontSize: '0.68rem',
    fontWeight: 700,
    letterSpacing: '0.09em',
    textTransform: 'uppercase',
    color: 'rgba(226, 232, 240, 0.65)',
  },
  // Takes the visual slot a match score would occupy on a job board.
  panelAvatar: {
    width: '3.4rem',
    height: '3.4rem',
    borderRadius: '999px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.15rem',
    fontWeight: 800,
    color: '#0f172a',
    backgroundColor: '#f8fafc',
    border: '0.14648rem solid rgba(248, 250, 252, 0.35)',
    flexShrink: 0,
  },
  panelName: {
    fontSize: '1rem',
    fontWeight: 700,
    color: '#f8fafc',
    maxWidth: '100%',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  panelCompany: {
    fontSize: '0.82rem',
    color: 'rgba(226, 232, 240, 0.75)',
    maxWidth: '100%',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  panelConnection: {
    marginTop: '0.15rem',
    padding: '0.18rem 0.6rem',
    borderRadius: '999px',
    fontSize: '0.72rem',
    fontWeight: 700,
    whiteSpace: 'nowrap',
    maxWidth: '100%',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  panelEmpty: { fontSize: '0.85rem', color: 'rgba(226, 232, 240, 0.7)' },
};

// The author's LinkedIn photo when the scraper captured one; initials
// otherwise. onError covers LinkedIn's signed image URLs expiring — those
// carry an `e=<expiry>` param and will eventually 403.
const AuthorAvatar = ({ name, imageUrl }) => {
  const [failed, setFailed] = useState(false);
  if (imageUrl && !failed) {
    return (
      <img
        src={imageUrl}
        alt=""
        onError={() => setFailed(true)}
        style={{ ...s.panelAvatar, objectFit: 'cover' }}
      />
    );
  }
  return <div style={s.panelAvatar}>{getInitials(name)}</div>;
};

const JobCard = ({ app, isSelected, onViewDetails }) => {
  const [hovered, setHovered] = useState(false);
  const raised = hovered || isSelected;

  const handleOpen = () => {
    if (onViewDetails) onViewDetails(app);
  };

  const connection = CONNECTION_LABELS[app.author?.connectionStatus];

  return (
    <div
      role="button"
      tabIndex={0}
      // Same surface tokens as the dashboard's shadcn Card; border-border is
      // explicit because this page sits outside an `hd-ui` scope, where the
      // default border colour would fall back to currentColor.
      className={`rounded-lg border border-border bg-card transition-[border-color,box-shadow] duration-200 ${
        raised ? 'shadow-md' : 'shadow-sm'
      }`}
      style={{ ...s.card, ...(raised && { borderColor: 'var(--color-brand-primary, var(--hd-indigo-500))' }) }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={handleOpen}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleOpen();
        }
      }}
    >
      <div style={s.main}>
        <div style={s.headerRow}>
          <div style={s.logo}>{app.company ? app.company.charAt(0).toUpperCase() : '?'}</div>
          <div style={{ minWidth: 0 }}>
            <h3 style={s.title} title={app.role}>
              {app.role}
            </h3>
            <div style={s.subtitle}>
              <span style={s.subtitleCompany} title={app.company}>
                {app.company}
              </span>
              <span style={s.metaDot}>·</span>
              <span style={{ whiteSpace: 'nowrap' }}>{app.appliedAt}</span>
            </div>
          </div>
        </div>

        <div style={s.metaRow}>
          <span style={s.metaItem}>
            <MapPin size="0.85rem" /> {app.location}
          </span>
          {app.jobType && (
            <>
              <span style={s.metaDot}>·</span>
              <span style={s.metaItem}>
                <Briefcase size="0.85rem" /> {app.jobType}
              </span>
            </>
          )}
        </div>

        <div style={s.badgeRow}>
          <span style={{ ...s.statusBadge, backgroundColor: app.statusBg, color: app.statusColor }}>
            {app.status === 'Connection pending' ? 'Pending' : app.status}
          </span>
          {/* An unscored post has no match to show; "null% match" would read as a score. */}
          {app.relevanceScore != null && (
            <span style={{ ...s.matchBadge, ...getMatchBadgeStyle(app.relevanceScore) }}>
              {app.relevanceScore}% match
            </span>
          )}
        </div>

        <div style={s.footer}>
          <span style={s.viewDetails}>
            View details <ArrowRight size="0.8rem" />
          </span>
        </div>
      </div>

      <div style={s.panel}>
        {app.author ? (
          <>
            <span style={s.panelLabel}>Posted by</span>
            <AuthorAvatar name={app.author.name} imageUrl={app.imageUrl} />
            <span style={s.panelName} title={app.author.name}>
              {app.author.name}
            </span>
            {app.author.company && (
              <span style={s.panelCompany} title={app.author.company}>
                {app.author.company}
              </span>
            )}
            {connection && (
              <span style={{ ...s.panelConnection, ...connection.tint }}>{connection.text}</span>
            )}
          </>
        ) : (
          <>
            <span style={s.panelLabel}>Posted by</span>
            <span style={s.panelEmpty}>Author unknown</span>
          </>
        )}
      </div>
    </div>
  );
};

export default JobCard;
