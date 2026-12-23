"use client";

// The desktop's message card (DashboardPage/components/MessageCard), read-only: who it goes to, the message, and a View button; nothing to select or edit.
import { useState } from "react";
import { Eye, MapPin } from "lucide-react";
import Button from "../../desktop/components/ui/Button.jsx";
import { MessageCardStyles as styles } from "./styles.js";

const missingText = { fontStyle: "italic", color: "var(--hd-slate-400)" };

/**
 * @param {{
 *   message: { name: string, company: string, location: string, subject?: string, body: string },
 *   isEmail: boolean,
 *   onOpen: () => void,
 *   onView: () => void,
 * }} props
 */
export default function MessageCard({ message, isEmail, onOpen, onView }) {
  const [hovered, setHovered] = useState(false);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onOpen();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      style={{
        ...styles.jobCard,
        position: "relative",
        ...(hovered && styles.jobCardSelected),
        cursor: "pointer",
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={onOpen}
      onKeyDown={handleKeyDown}
    >
      <div
        style={{
          ...styles.logoBox,
          backgroundColor: "var(--hd-indigo-50)",
          color: "var(--hd-indigo-800)",
          fontSize: "1.125rem",
        }}
      >
        {message.company ? message.company.charAt(0).toUpperCase() : "?"}
      </div>

      <div style={styles.leftInfo}>
        <div style={styles.jobTitle}>{message.name}</div>
        <div style={styles.jobMeta}>
          <span style={styles.companyName}>{message.company}</span>
          <span style={styles.metaCurrentPoint}>
            {/* Fixed size: in a flex row a long location squeezed the pin to zero width. */}
            <MapPin size="0.75rem" style={{ flexShrink: 0 }} /> {message.location || "Unknown"}
          </span>
        </div>
      </div>

      {/* The desktop fills a missing body with a stand-in; here a missing one is said, never invented. */}
      <div style={styles.messageContainer}>
        {isEmail ? (
          <>
            <b>Subject:</b> {message.subject || <span style={missingText}>not synced</span>}
            <br />
            {message.body || <span style={missingText}>Message text not synced.</span>}
          </>
        ) : (
          message.body || <span style={missingText}>Message text not synced.</span>
        )}
      </div>

      <div style={styles.actionInfo}>
        <Button
          variant="primary"
          size="sm"
          style={{ minWidth: "6.5rem" }}
          onClick={(e) => {
            e.stopPropagation();
            onView();
          }}
        >
          <Eye size="1rem" /> View
        </Button>
      </div>
    </div>
  );
}
