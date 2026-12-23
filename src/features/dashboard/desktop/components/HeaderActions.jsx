"use client";

// The desktop's page header status chip (components/HeaderActions), read-only: a dot and what the agent is doing, from its last heartbeat.
import { useEffect, useState } from "react";
import { useAgent } from "../../components/DashboardShell.jsx";
import { agentPresence } from "../../rules.js";
import { relativeTime } from "../../metrics.js";

const styles = {
  headerActions: {
    display: "flex",
    alignItems: "center",
    gap: "0.75rem",
  },
  statusChip: {
    display: "inline-flex",
    alignItems: "center",
    gap: "0.5rem",
    padding: "0.5rem 0.875rem",
    backgroundColor: "var(--hd-white)",
    border: "1px solid var(--hd-gray-200)",
    borderRadius: "9999px",
    fontSize: "0.875rem",
    fontWeight: 500,
  },
  statusDot: {
    width: "0.5rem",
    height: "0.5rem",
    borderRadius: "50%",
    flexShrink: 0,
  },
  statusText: {
    display: "inline-block",
    lineHeight: 1.2,
  },
};

const IDLE_PHRASES = [
  "Synchronizing",
  "Optimizing",
  "Analyzing market",
  "Scanning opportunities",
  "Calibrating models",
  "Indexing profiles",
  "Refining strategy",
  "Standing by",
];

/** What the chip says: the live step, the desktop's idle phrases while the app is reporting, or when it was last seen. */
function statusOf(agent, error, idleIndex) {
  if (!agent) return error ? "Couldn't check on your desktop app" : "Checking on your desktop app…";
  const presence = agentPresence(agent);
  if (presence === "never") return "Desktop app not connected";
  if (presence === "offline") return `Desktop app last seen ${relativeTime(agent.lastSeenAt).toLowerCase()}`;
  return agent.activity || `${IDLE_PHRASES[idleIndex]}…`;
}

const HeaderActions = () => {
  const { data: agent, error } = useAgent();
  const [idleIndex, setIdleIndex] = useState(0);
  const online = agentPresence(agent) === "online";
  const isRunning = online && !!(agent?.activeRun || agent?.activity);
  const cycling = online && !agent?.activity;

  // Cycle through the desktop's status words only while the app is reporting and idle.
  useEffect(() => {
    if (!cycling) return undefined;
    const interval = setInterval(() => {
      setIdleIndex((prev) => (prev + 1) % IDLE_PHRASES.length);
    }, 2500);
    return () => clearInterval(interval);
  }, [cycling]);

  const statusText = statusOf(agent, error, idleIndex);
  const dotColor = isRunning ? "#22C55E" : "#CBD5E1";

  return (
    <div style={styles.headerActions}>
      <style>{`
        @keyframes hd-status-pulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.45; transform: scale(0.85); } }
      `}</style>

      <div style={styles.statusChip}>
        <span
          style={{
            ...styles.statusDot,
            backgroundColor: dotColor,
            ...(isRunning ? { animation: "hd-status-pulse 1.6s ease-in-out infinite" } : {}),
          }}
        />
        <span
          key={statusText}
          style={{ ...styles.statusText, color: isRunning ? "var(--hd-slate-900)" : "var(--hd-slate-500)" }}
        >
          {statusText}
        </span>
      </div>
    </div>
  );
};

export default HeaderActions;
