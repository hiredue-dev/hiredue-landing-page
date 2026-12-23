"use client";

// One outreach card (desktop OutreachPage/OutreachCard): the opening on the left, the person the agent is reaching out to on a panel down the right.
import { useState } from "react";
import { ArrowRight, ChevronDown, Linkedin, MapPin, Users } from "lucide-react";

const getMatchBadgeStyle = (matchPercentage = 0) => {
  if (matchPercentage >= 80) return { color: 'var(--hd-emerald-800)', backgroundColor: 'var(--hd-emerald-100)', border: '1px solid var(--hd-emerald-300)' };
  if (matchPercentage >= 60) return { color: 'var(--hd-amber-800)', backgroundColor: 'var(--hd-amber-100)', border: '1px solid var(--hd-amber-300)' };
  return { color: 'var(--hd-red-800)', backgroundColor: 'var(--hd-red-100)', border: '1px solid var(--hd-red-300)' };
};

const getInitials = (name = '') => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
};

const s = {
  card: { overflow: 'hidden', flexShrink: 0 },
  row: { display: 'flex', alignItems: 'stretch', cursor: 'pointer' },

  main: { flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '0.9rem', padding: '1.35rem 1.6rem' },
  headerRow: { display: 'flex', alignItems: 'flex-start', gap: '0.95rem', minWidth: 0 },
  logo: {
    width: '3.2rem', height: '3.2rem', flexShrink: 0, borderRadius: 'var(--radius-lg)',
    border: '0.07325rem solid var(--hd-gray-200)', backgroundColor: 'var(--hd-white)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: '1.2rem', fontWeight: 800, color: 'var(--hd-slate-900)', overflow: 'hidden',
  },
  title: {
    margin: 0, fontSize: '1.35rem', fontWeight: 700, color: 'var(--hd-slate-900)', letterSpacing: '-0.01em',
    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
  },
  subtitle: {
    marginTop: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.4rem',
    fontSize: '0.95rem', color: 'var(--hd-slate-500)', minWidth: 0,
  },
  subtitleCompany: { fontWeight: 600, color: 'var(--hd-slate-700)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },

  metaRow: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem 0.85rem', fontSize: '0.92rem', color: 'var(--hd-slate-600)' },
  metaItem: { display: 'inline-flex', alignItems: 'center', gap: '0.35rem', whiteSpace: 'nowrap' },
  metaDot: { color: '#cbd5e1' },

  badgeRow: { display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' },
  statusBadge: { padding: '0.25rem 0.75rem', borderRadius: '999px', fontSize: '0.85rem', fontWeight: 600, whiteSpace: 'nowrap' },
  matchBadge: { padding: '0.22rem 0.7rem', borderRadius: '999px', fontSize: '0.85rem', fontWeight: 700, whiteSpace: 'nowrap' },

  footer: {
    marginTop: '0.15rem', paddingTop: '0.85rem', borderTop: '0.07325rem solid var(--hd-slate-100)',
    display: 'flex', alignItems: 'center', justifyContent: 'flex-start', gap: '1rem',
  },
  viewDetails: {
    display: 'inline-flex', alignItems: 'center', gap: '0.35rem',
    fontSize: '0.9rem', fontWeight: 600, color: 'var(--color-brand-primary, var(--hd-indigo-500))',
  },

  // Inset with rounded corners, like the Job Posts panel, rather than flush to the card's edge.
  panel: {
    width: '15rem', flexShrink: 0, minWidth: 0, margin: '0.55rem', padding: '1.25rem 1rem',
    borderRadius: 'var(--radius-lg)', background: '#1e293b',
    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
    gap: '0.5rem', textAlign: 'center',
  },
  panelLabel: {
    fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase',
    color: 'rgba(226, 232, 240, 0.55)',
  },
  panelAvatar: {
    width: '3rem', height: '3rem', borderRadius: '999px', marginTop: '0.35rem',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)', color: '#e2e8f0', fontSize: '1rem', fontWeight: 700,
  },
  panelName: {
    marginTop: '0.35rem', fontSize: '0.92rem', fontWeight: 700, color: '#f1f5f9',
    maxWidth: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
  },
  panelHeadline: {
    fontSize: '0.75rem', color: 'rgba(226, 232, 240, 0.7)', maxWidth: '100%',
    display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
  },
  // Literal colours, not --hd-* tokens: the panel is dark in both themes, and the
  // 300 tokens flip to deep tints in dark mode, which vanished against it.
  panelTag: {
    marginTop: '0.3rem', padding: '0.18rem 0.6rem', borderRadius: '999px',
    fontSize: '0.7rem', fontWeight: 700, whiteSpace: 'nowrap',
    maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis',
    backgroundColor: 'rgba(148, 163, 184, 0.2)', color: '#cbd5e1',
  },
  panelPosterTag: { backgroundColor: 'rgba(96, 165, 250, 0.2)', color: '#93c5fd' },
  panelEmpty: { fontSize: '0.85rem', color: 'rgba(226, 232, 240, 0.7)' },

  moreBar: {
    width: '100%', padding: '0.7rem 1.6rem', border: 'none', borderTop: '0.07325rem solid var(--hd-slate-100)',
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    cursor: 'pointer', background: 'var(--hd-slate-50)', textAlign: 'left',
  },
  moreLabel: {
    display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
    fontSize: '0.87rem', fontWeight: 600, color: 'var(--hd-slate-700)',
  },
  moreChevron: { color: 'var(--hd-slate-400)', transition: 'transform 150ms ease', flexShrink: 0 },
  moreList: { padding: '0.3rem 1.6rem 1rem', display: 'flex', flexDirection: 'column', gap: '0.6rem', background: 'var(--hd-slate-50)' },
  moreItem: { display: 'flex', alignItems: 'center', gap: '0.7rem' },
  moreAvatar: {
    width: '2.15rem', height: '2.15rem', borderRadius: '999px', flexShrink: 0,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'var(--hd-slate-200)', color: 'var(--hd-slate-600)', fontSize: '0.75rem', fontWeight: 700,
  },
  moreName: { fontSize: '0.87rem', fontWeight: 600, color: 'var(--hd-slate-900)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  moreMeta: { fontSize: '0.78rem', color: 'var(--hd-slate-500)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  moreLink: {
    marginLeft: 'auto', flexShrink: 0, display: 'flex', color: 'var(--color-brand-primary, var(--hd-indigo-500))',
    border: 'none', background: 'transparent', padding: 0, cursor: 'pointer',
  },
};

// LinkedIn's signed image URLs carry an `e=<expiry>` param and eventually 403,
// so every avatar falls back to initials on error rather than showing a broken
// image. Same treatment the Job Posts card gives the author photo.
const Avatar = ({ name, imageUrl, style }) => {
  const [failed, setFailed] = useState(false);
  if (imageUrl && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- LinkedIn's signed image URLs expire; next/image would proxy and cache them
      <img
        src={imageUrl}
        alt=""
        onError={() => setFailed(true)}
        style={{ ...style, objectFit: 'cover', backgroundColor: 'var(--hd-slate-50)' }}
      />
    );
  }
  return <div style={style}>{getInitials(name)}</div>;
};

const OutreachCard = ({ row, isSelected, onViewDetails }) => {
  const [hovered, setHovered] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const raised = hovered || isSelected;
  const open = () => onViewDetails?.(row);
  const others = row.otherPeople || [];

  return (
    <div
      className={`rounded-lg border border-border bg-card transition-[border-color,box-shadow] duration-200 ${
        raised ? 'shadow-md' : 'shadow-sm'
      }`}
      style={{ ...s.card, ...(raised && { borderColor: 'var(--color-brand-primary, var(--hd-indigo-500))' }) }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        role="button"
        tabIndex={0}
        style={s.row}
        onClick={open}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            open();
          }
        }}
      >
        <div style={s.main}>
          <div style={s.headerRow}>
            {/* Company logo scraped from the job card; initial letter otherwise. */}
            <Avatar name={row.company} imageUrl={row.imageUrl} style={s.logo} />
            <div style={{ minWidth: 0 }}>
              <h3 style={s.title} title={row.role}>{row.role}</h3>
              <div style={s.subtitle}>
                <span style={s.subtitleCompany} title={row.company}>{row.company}</span>
                <span style={s.metaDot}>·</span>
                <span style={{ whiteSpace: 'nowrap' }}>{row.createdAtRelative}</span>
              </div>
            </div>
          </div>

          <div style={s.metaRow}>
            <span style={s.metaItem}><MapPin size="0.85rem" /> {row.location}</span>
            {row.person?.group && (
              <>
                <span style={s.metaDot}>·</span>
                <span style={s.metaItem} title={row.person.group}>{row.person.group}</span>
              </>
            )}
          </div>

          <div style={s.badgeRow}>
            <span style={{ ...s.statusBadge, backgroundColor: row.statusBg, color: row.statusColor }}>
              {row.statusLabel}
            </span>
            {row.relevanceScore != null && (
              <span style={{ ...s.matchBadge, ...getMatchBadgeStyle(row.relevanceScore) }}>
                {row.relevanceScore}% match
              </span>
            )}
          </div>

          <div style={s.footer}>
            <span style={s.viewDetails}>View details <ArrowRight size="0.8rem" /></span>
          </div>
        </div>

        <div style={s.panel}>
          <span style={s.panelLabel}>Reaching out to</span>
          {row.person ? (
            <>
              <Avatar name={row.person.name} imageUrl={row.person.imageUrl} style={s.panelAvatar} />
              <span style={s.panelName} title={row.person.name}>{row.person.name}</span>
              {row.person.headline && (
                <span style={s.panelHeadline} title={row.person.headline}>{row.person.headline}</span>
              )}
              <span style={{ ...s.panelTag, ...(row.person.isJobPoster ? s.panelPosterTag : {}) }}>
                <Linkedin size="0.65rem" style={{ marginRight: '0.25rem', verticalAlign: '-0.05rem' }} />
                {row.person.isJobPoster ? 'Job poster' : row.person.source || 'Contact'}
                {row.person.degree ? ` · ${row.person.degree}` : ''}
              </span>
            </>
          ) : (
            <span style={s.panelEmpty}>No contact found</span>
          )}
        </div>
      </div>

      {others.length > 0 && (
        <>
          <button
            type="button"
            style={s.moreBar}
            aria-expanded={showMore}
            onClick={(e) => {
              e.stopPropagation();
              setShowMore((v) => !v);
            }}
          >
            <span style={s.moreLabel}>
              <Users size="0.85rem" /> Show more people you can reach out to ({others.length})
            </span>
            <ChevronDown size="1rem" style={{ ...s.moreChevron, transform: showMore ? 'rotate(180deg)' : 'none' }} />
          </button>

          {showMore && (
            <div style={s.moreList}>
              {others.map((person, i) => (
                <div key={person.profileUrl || `${person.name}-${i}`} style={s.moreItem}>
                  <Avatar name={person.name} imageUrl={person.imageUrl} style={s.moreAvatar} />
                  <div style={{ minWidth: 0 }}>
                    <div style={s.moreName} title={person.name}>{person.name}</div>
                    <div style={s.moreMeta}>
                      {person.isJobPoster ? 'Job poster' : person.source || 'Contact'}
                      {person.degree ? ` · ${person.degree}` : ''}
                      {person.group ? ` · ${person.group}` : ''}
                    </div>
                  </div>
                  {person.profileUrl && (
                    <a
                      href={person.profileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      style={s.moreLink}
                      aria-label={`Open ${person.name}'s LinkedIn profile`}
                    >
                      <Linkedin size="1rem" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default OutreachCard;