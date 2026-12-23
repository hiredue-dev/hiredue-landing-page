"use client";

// The desktop Schedule page's automation drawer, read-only: its switch state, next and last run, the run in flight and its previous runs.
/* eslint-disable @next/next/no-img-element -- the platform marks are small bundled files, as on the desktop */
import { Activity, Calendar, Clock, RotateCcw, X } from "lucide-react";
import Dialog from "../../desktop/components/ui/Dialog.jsx";
import { styles } from "../../desktop/pages/ApplicationPage/components/SidebarModal/styles.js";
import "../../desktop/pages/ApplicationPage/components/SidebarModal/SidebarModal.css";
import { LIVE_COUNTERS, formatCountdown, formatDuration } from "../../rules.js";
import PowerButton from "./PowerButton.jsx";
import { DEFAULT_ACTIVITY_LABEL, flowOfTask, formatElapsed, formatWhen, runElapsedMs } from "./flows.js";

// Only counters the run actually moved: a row of zeroes reads as broken.
const movedCounters = (summary) => LIVE_COUNTERS.filter((c) => Number(summary?.[c.key]) > 0);

const AutomationPanel = ({ flow, state, activeRun, activityLabel, isRunning, now, automationEnabled, recentRuns, onClose }) => {
  if (!flow) return null;

  const switchedOn = !state?.switchedOff;
  const live = automationEnabled && switchedOn;
  const powerState = !live ? "off" : isRunning ? "running" : "on";

  const next = state?.nextRunAt ?? null;
  // The active-run record only belongs to this flow when it names this task.
  const mineActive = isRunning && flowOfTask(activeRun?.automationTask)?.key === flow.key ? activeRun : null;
  const elapsed = mineActive?.startedAt ? formatElapsed(runElapsedMs(mineActive, now)) : null;
  const summary = mineActive?.summary || {};
  const counters = movedCounters(summary);
  const previous = (recentRuns || []).filter((r) => flowOfTask(r.automationTask)?.key === flow.key);

  return (
    <Dialog.Root open={!!flow} onOpenChange={(open) => !open && onClose()} modal="trap-focus">
      <Dialog.Content popupClassName="sidebar-modal__popup hd-run-drawer" backdropClassName="sidebar-modal__backdrop">
        <Dialog.Close style={styles.closeButton} aria-label="Close details">
          <X size="1em" />
        </Dialog.Close>

        <div style={styles.header}>
          <div className="hd-drawer__title-row">
            <Dialog.Title style={{ ...styles.jobTitle, display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: 0 }}>
              <img className="hd-drawer__logo" src={flow.logo} alt="" />
              {flow.label}
            </Dialog.Title>
            <div className="hd-drawer__switch" style={{ "--power-accent": flow.accent }}>
              <PowerButton state={powerState} accent={flow.accent} label={`Run ${flow.label} on schedule`} />
              <span
                className={`hd-drawer__switch-state${powerState === "off" ? "" : ` hd-drawer__switch-state--${powerState}`}`}
                aria-hidden="true"
              >
                {powerState === "running" ? "Running" : powerState === "on" ? "On" : "Off"}
              </span>
            </div>
          </div>
          <div style={styles.companyName}>{flow.blurb}</div>
          {isRunning && mineActive && (
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <span style={{ ...styles.statusButton, borderColor: flow.accent, color: flow.accent }}>
                {activityLabel || DEFAULT_ACTIVITY_LABEL}
              </span>
            </div>
          )}
        </div>

        {automationEnabled && isRunning && !switchedOn && (
          <div className="hd-drawer__note hd-drawer__note--warning">
            <Clock size={16} aria-hidden="true" />
            <div>The run in progress will finish. No new runs will start until it is switched back on in the desktop app.</div>
          </div>
        )}

        <div style={styles.metaGrid}>
          <div style={styles.metaItem}>
            <div style={styles.metaLabel}>
              <Calendar size="1em" /> Next run
            </div>
            <div style={styles.metaValue}>
              {!automationEnabled ? "Paused" : !switchedOn ? "Off" : next ? formatCountdown(next - now) : "Not scheduled"}
            </div>
          </div>
          <div style={styles.metaItem}>
            <div style={styles.metaLabel}>
              <RotateCcw size="1em" /> Last run
            </div>
            <div style={styles.metaValue}>{formatWhen(state?.lastRunAt)}</div>
          </div>
          <div style={styles.metaItem}>
            <div style={styles.metaLabel}>
              <Clock size="1em" /> {isRunning ? "Running for" : "Scheduled"}
            </div>
            <div style={styles.metaValue}>
              {isRunning ? elapsed || "just started" : next && live ? formatWhen(next) : "—"}
            </div>
          </div>
        </div>

        {!isRunning && state?.freeTierGated && (
          <p style={{ ...styles.paragraph, marginTop: "0.5rem", padding: "0 1.75rem" }}>
            You&rsquo;re on the free plan, which includes one run of {flow.label} per week. This week&rsquo;s run has
            already happened — the date above is when the next one unlocks, not the scheduler&rsquo;s usual retry
            cadence. Upgrade to run it daily instead.
          </p>
        )}

        <div style={styles.contentArea} className="glassy-scrollbar">
          {isRunning && counters.length > 0 && (
            <>
              <h3 style={styles.sectionTitle}>
                <Activity size="1em" style={{ marginRight: "0.4rem", verticalAlign: "-2px" }} />
                This run so far
              </h3>
              <ul style={styles.list}>
                {counters.map((c) => (
                  <li key={c.key} style={styles.listItem}>
                    <strong>{summary[c.key]}</strong> {c.label}
                  </li>
                ))}
              </ul>
            </>
          )}

          <h3 style={styles.sectionTitle}>Previous runs</h3>
          {previous.length === 0 ? (
            <div className="hd-viewer__stage hd-viewer__stage--empty">
              <div className="hd-viewer__placeholder">
                <p>No recent runs.</p>
                <p className="hd-viewer__hint">
                  {flow.label} has no run among the latest ones your desktop app reported. Live views and
                  recordings stay in the desktop app.
                </p>
              </div>
            </div>
          ) : (
            <ul style={{ ...styles.list, paddingLeft: 0, listStyle: "none" }}>
              {previous.map((r) => {
                const moved = movedCounters(r.summary);
                return (
                  <li key={r.id} style={{ ...styles.listItem, marginBottom: "0.75rem" }}>
                    <strong style={{ color: "var(--color-content-primary)" }}>{formatWhen(r.startTime)}</strong>
                    {r.durationMs != null && ` · ${formatDuration(r.durationMs)}`}
                    {` · ${r.isSuccessful ? "Finished" : "Stopped early"}`}
                    {moved.length > 0 && (
                      <div>{moved.map((c) => `${r.summary[c.key]} ${c.label}`).join(" · ")}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
};

export default AutomationPanel;
