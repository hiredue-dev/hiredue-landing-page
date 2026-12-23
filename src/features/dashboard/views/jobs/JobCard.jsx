"use client";

// One job on the Jobs page grid (desktop JobsPage JobCard), with the same anatomy as the ATS board's cards.
import { useState } from "react";
import { atsPageStyles as atsStyles } from "../../desktop/pages/AtsPage/stylesNew.js";

const getInitials = (name = "") => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
};

const AVATAR_COLORS = ["#6366F1", "#8B5CF6", "#EC4899", "#F59E0B", "#10B981", "#3B82F6", "#EF4444", "#14B8A6"];

// Hash the name so a company always gets the same colour across renders/pages.
const getAvatarColor = (name = "") => {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

const getMatchBadgeStyle = (matchPercentage = 0) => {
  if (matchPercentage >= 80) return { color: "var(--hd-emerald-800)", backgroundColor: "var(--hd-emerald-100)", border: "1px solid var(--hd-emerald-300)" };
  if (matchPercentage >= 60) return { color: "var(--hd-amber-800)", backgroundColor: "var(--hd-amber-100)", border: "1px solid var(--hd-amber-300)" };
  return { color: "var(--hd-red-800)", backgroundColor: "var(--hd-red-100)", border: "1px solid var(--hd-red-300)" };
};

// Real company logo when the scraper captured one, initials otherwise; onError falls back if the portal's CDN 404s later.
const CompanyAvatar = ({ name, imageUrl }) => {
  const [failed, setFailed] = useState(false);
  if (imageUrl && !failed) {
    return (
      <div
        style={{
          ...atsStyles.avatarInitials,
          backgroundColor: "var(--hd-white)",
          border: "0.07325rem solid var(--hd-gray-200)",
          overflow: "hidden",
          padding: "0.15rem",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- third-party logo URLs that may expire; next/image would proxy and cache them */}
        <img src={imageUrl} alt="" onError={() => setFailed(true)} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
      </div>
    );
  }
  return <div style={{ ...atsStyles.avatarInitials, backgroundColor: getAvatarColor(name) }}>{getInitials(name)}</div>;
};

const JobCard = ({ job, isSelected, onClick }) => {
  const [hovered, setHovered] = useState(false);
  const raised = hovered || isSelected;

  return (
    <div
      role="button"
      tabIndex={0}
      className={`rounded-lg border border-border bg-card transition-[border-color,box-shadow] duration-200 ${raised ? "shadow-md" : "shadow-sm"}`}
      style={{
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        cursor: "pointer",
        ...(raised && { borderColor: "var(--color-brand-primary, var(--hd-indigo-500))" }),
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
    >
      <div style={atsStyles.cardHeader}>
        <div style={atsStyles.cardHeaderLeft}>
          <CompanyAvatar name={job.company} imageUrl={job.imageUrl} />
          <div style={atsStyles.cardTitle} title={job.company}>
            {job.company}
          </div>
        </div>
        {job.hasRelevance && (
          <span
            style={{ ...atsStyles.matchBadge, ...getMatchBadgeStyle(job.matchPercentage) }}
            title={job.isRelevant ? "Relevant opening" : "Below relevance threshold"}
          >
            {job.matchPercentage}% Match
          </span>
        )}
      </div>

      <div style={atsStyles.cardBody}>
        <div style={atsStyles.infoRow}>
          <span style={atsStyles.infoLabel}>Role</span>
          <span style={atsStyles.infoValue} title={job.role}>
            {job.role}
          </span>
        </div>
        <div style={atsStyles.infoRow}>
          <span style={atsStyles.infoLabel}>Location</span>
          <span style={atsStyles.infoValue} title={job.location}>
            {job.location}
          </span>
        </div>
      </div>

      <div style={atsStyles.cardFooter}>
        <span style={{ display: "flex", alignItems: "center", gap: "0.5rem", minWidth: 0 }}>
          <span
            style={{
              fontSize: "0.72rem",
              fontWeight: 700,
              padding: "0.15rem 0.5rem",
              borderRadius: "999px",
              backgroundColor: job.statusBg,
              color: job.statusColor,
              whiteSpace: "nowrap",
            }}
          >
            {job.status}
          </span>
          <span style={atsStyles.cardDate}>{job.appliedAt}</span>
        </span>
        <span style={atsStyles.viewDetails}>View details →</span>
      </div>
    </div>
  );
};

export default JobCard;
