"use client";

// The desktop's ATS board columns and job cards (pages/AtsPage/NewAtsPage), read-only: same look, no dragging between stages.
import { useState } from "react";
import { Inbox } from "lucide-react";
import Tooltip from "../../desktop/components/ui/Tooltip.jsx";
import { atsPageStyles as styles } from "../../desktop/pages/AtsPage/stylesNew.js";

// The desktop loads each column five cards at a time as it scrolls.
const LIMIT = 5;

const getInitials = (name = "") => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
};

const AVATAR_COLORS = ["#6366F1", "#8B5CF6", "#EC4899", "#F59E0B", "#10B981", "#3B82F6", "#EF4444", "#14B8A6"];

const getMatchBadgeStyle = (matchPercentage = 0) => {
  if (matchPercentage >= 80) {
    return { color: "var(--hd-emerald-800)", backgroundColor: "var(--hd-emerald-100)", border: "1px solid var(--hd-emerald-300)" };
  }
  if (matchPercentage >= 60) {
    return { color: "var(--hd-amber-800)", backgroundColor: "var(--hd-amber-100)", border: "1px solid var(--hd-amber-300)" };
  }
  return { color: "var(--hd-red-800)", backgroundColor: "var(--hd-red-100)", border: "1px solid var(--hd-red-300)" };
};

const getAvatarColor = (name = "") => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

// The desktop's card date: "Today" or whole days ago.
const cardDate = (date) => {
  if (!date) return "Recently";
  const days = Math.floor((new Date() - new Date(date)) / (1000 * 60 * 60 * 24));
  return days === 0 ? "Today" : `${days}d ago`;
};

// Keyed by rules.js PIPELINE_COLUMNS keys; the colours are the desktop's per-stage accents.
const COLUMN_ACCENTS = {
  relevant: "#f97316",
  connection: "#eab308",
  message: "#8b5cf6",
  applied: "#22c55e",
  interview: "#3b82f6",
};

const InitialsAvatar = ({ name }) => (
  <div style={{ ...styles.avatarInitials, backgroundColor: getAvatarColor(name) }}>{getInitials(name)}</div>
);

/** One card as rules.js pipelineColumns shapes it: { id, kind, title, company, location, match, date }. */
const JobCard = ({ card, onCardClick }) => {
  const company = card.company || "Unknown Company";
  const open = () => onCardClick(card);
  return (
    <div
      role="button"
      tabIndex={0}
      style={styles.jobCard}
      onClick={open}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } }}
    >
      <div style={styles.cardHeader}>
        <div style={styles.cardHeaderLeft}>
          <InitialsAvatar name={company} />
          <Tooltip.Provider>
            <Tooltip.Root>
              {/* The shared trigger sets line-height: 0 for icon triggers, which collapses a text trigger to nothing. */}
              <Tooltip.Trigger render={<span />} style={{ minWidth: 0, overflow: "hidden", lineHeight: "normal" }}>
                <div style={styles.cardTitle}>{company}</div>
              </Tooltip.Trigger>
              <Tooltip.Content side="top">{company}</Tooltip.Content>
            </Tooltip.Root>
          </Tooltip.Provider>
        </div>
        {/* A post the agent has not scored has no match; unknown is not 0%. */}
        {card.match != null && (
          <span style={{ ...styles.matchBadge, ...getMatchBadgeStyle(card.match) }}>{card.match}% Match</span>
        )}
      </div>

      <div style={styles.cardBody}>
        <div style={styles.infoRow}>
          <span style={styles.infoLabel}>Role</span>
          <span style={styles.infoValue}>{card.title || "N/A"}</span>
        </div>
        <div style={styles.infoRow}>
          <span style={styles.infoLabel}>Location</span>
          <span style={styles.infoValue}>{card.location || "Not specified"}</span>
        </div>
      </div>

      <div style={styles.cardFooter}>
        <span style={styles.cardDate}>{cardDate(card.date)}</span>
        <span style={styles.viewDetails}>View details →</span>
      </div>
    </div>
  );
};

/** A stage column; `cards` is null while loading. More cards appear as it scrolls, like the desktop's paging. */
export const Column = ({ id, title, cards, onCardClick }) => {
  const [shown, setShown] = useState(LIMIT);
  const hasMore = !!cards && shown < cards.length;

  const handleScroll = (e) => {
    const { scrollTop, scrollHeight, clientHeight } = e.target;
    if (scrollHeight - scrollTop <= clientHeight + 50 && hasMore) setShown((n) => n + LIMIT);
  };

  const accentColor = COLUMN_ACCENTS[id] || "#9ca3af";

  return (
    <div style={{ ...styles.columnContainer, "--column-accent": accentColor }}>
      <div style={styles.columnHeader}>
        <div style={{ ...styles.columnDot, backgroundColor: accentColor }} />
        <h3 style={styles.columnTitle}>{title}</h3>
        <span style={styles.columnCount}>{cards ? cards.length : "–"}</span>
      </div>

      <div style={styles.cardList} onScroll={handleScroll}>
        {cards?.slice(0, shown).map((card) => (
          <JobCard key={`${card.kind}-${card.id}`} card={card} onCardClick={onCardClick} />
        ))}

        {!cards && [0, 1].map((i) => (
          <div key={i} className="hd-skeleton" aria-hidden="true" style={{ ...styles.cardPlaceholder, border: "none" }} />
        ))}

        {/* Scrolling may not be possible when the first cards fit, so the rest can also be asked for. */}
        {hasMore && (
          <button
            type="button"
            onClick={() => setShown((n) => n + LIMIT)}
            style={{ ...styles.loadingMarker, border: "none", background: "transparent", cursor: "pointer", fontWeight: 600, color: "var(--color-brand-primary, var(--hd-indigo-500))" }}
          >
            Show more ({cards.length - shown})
          </button>
        )}

        {cards && cards.length === 0 && (
          <div style={styles.emptyState}>
            <Inbox size={28} strokeWidth={1.5} style={styles.emptyIcon} aria-hidden="true" />
            <span>No items yet</span>
          </div>
        )}
      </div>
    </div>
  );
};
