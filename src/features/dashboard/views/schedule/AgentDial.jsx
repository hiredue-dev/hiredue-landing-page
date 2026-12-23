"use client";

// The desktop Schedule page's radial dial: the agent at the centre, every automation on the ring with its next run underneath.
/* eslint-disable @next/next/no-img-element -- the platform marks are small bundled files, as on the desktop */
import { Pause } from "lucide-react";
import { ThinkingOrb } from "thinking-orbs";
import { useDashboardTheme } from "../../desktop/hooks/useDashboardTheme.js";
import { formatCountdown } from "../../rules.js";
import { FLOWS, orbStateForStage } from "./flows.js";

// Where the nodes sit, as a fraction of the dial's width/height.
const NODE_RADIUS = 0.42;
const CENTRE = 0.5;

/** Angle for the nth flow, from 12 o'clock clockwise, evenly spaced. */
function angleFor(index, total) {
  return (index / total) * Math.PI * 2 - Math.PI / 2;
}

function nodePosition(index, total) {
  const a = angleFor(index, total);
  return {
    left: `${(CENTRE + Math.cos(a) * NODE_RADIUS) * 100}%`,
    top: `${(CENTRE + Math.sin(a) * NODE_RADIUS) * 100}%`,
  };
}

/** The agent itself: the same ThinkingOrb the dashboard header uses. */
const AgentOrb = ({ accent, orbState, stateLabel, speed, onClick }) => {
  const theme = useDashboardTheme();
  return (
    <button type="button" className="hd-orb" style={{ "--orb-accent": accent }} onClick={onClick} aria-label={stateLabel}>
      <span className="hd-orb__body">
        {/* size must be 64 or 20: the library ships exactly two presets and crashes on any other value. */}
        <ThinkingOrb state={orbState} size={64} theme={theme} speed={speed} aria-hidden="true" />
      </span>
      <span className="hd-orb__state">{stateLabel}</span>
    </button>
  );
};

const AgentDial = ({ flowState, runningFlowKey, automationEnabled, online, activityLabel, selectedKey, onSelect, now }) => {
  const total = FLOWS.length;
  const runningFlow = FLOWS.find((f) => f.key === runningFlowKey) || null;
  // Brand blue when nothing is running, as on the desktop.
  const accent = runningFlow?.accent || "#4055F5";

  const running = !!runningFlow && automationEnabled;
  // The desktop only knows Paused / Running / Idle; the web adds Offline, since an app that is not reporting runs nothing.
  const stateLabel = !automationEnabled ? "Paused" : runningFlow ? "Running" : online ? "Idle" : "Offline";

  return (
    <div className="hd-dial" style={{ "--dial-accent": accent }}>
      <svg className="hd-dial__spokes" viewBox="0 0 1 1" aria-hidden="true" preserveAspectRatio="none">
        {FLOWS.map((flow, i) => {
          const a = angleFor(i, total);
          const live = flow.key === runningFlowKey;
          return (
            <line
              key={flow.key}
              className={`hd-dial__spoke${live ? " hd-dial__spoke--live" : ""}`}
              x1={CENTRE}
              y1={CENTRE}
              x2={CENTRE + Math.cos(a) * NODE_RADIUS}
              y2={CENTRE + Math.sin(a) * NODE_RADIUS}
              vectorEffect="non-scaling-stroke"
            />
          );
        })}
      </svg>

      <AgentOrb
        accent={automationEnabled && online ? accent : "var(--hd-slate-400)"}
        orbState={orbStateForStage(activityLabel, running)}
        speed={running ? 1.15 : 0.3}
        stateLabel={stateLabel}
        onClick={() => onSelect(runningFlowKey ?? null)}
      />

      {FLOWS.map((flow, i) => {
        const state = flowState[flow.key] || {};
        const running = flow.key === runningFlowKey || !!state.running;
        const next = state.nextRunAt ?? null;

        // Priority order, as on the desktop: what it's doing now, then when it next runs, then why it isn't scheduled.
        const isTheRunningFlow = flow.key === runningFlowKey;
        const switchedOff = state.switchedOff;
        let when;
        if (!automationEnabled) when = "Paused";
        else if (running && switchedOff) when = "Finishing run, then off";
        else if (isTheRunningFlow && activityLabel) when = activityLabel;
        else if (running) when = "Running now";
        else if (switchedOff) when = "Off";
        else if (state.unavailable) when = "Unavailable";
        else if (next) when = formatCountdown(next - now);
        else when = "Not scheduled";

        const classes = [
          "hd-node",
          running ? "hd-node--running" : "",
          selectedKey === flow.key ? "hd-node--selected" : "",
          !automationEnabled || (switchedOff && !running) ? "hd-node--off" : "",
        ]
          .filter(Boolean)
          .join(" ");

        return (
          <button
            key={flow.key}
            type="button"
            className={classes}
            style={{ ...nodePosition(i, total), "--node-accent": flow.accent }}
            onClick={() => onSelect(flow.key)}
            aria-pressed={selectedKey === flow.key}
          >
            <span className="hd-node__dot-wrap">
              <span className="hd-node__dot">
                <img className="hd-node__logo" src={flow.logo} alt="" />
              </span>
              {automationEnabled && switchedOff && !running && (
                <span className="hd-node__off-badge" aria-hidden="true">
                  <Pause size={10} fill="currentColor" strokeWidth={0} />
                </span>
              )}
            </span>
            <span className="hd-node__label">{flow.label}</span>
            <span className={`hd-node__when${running && automationEnabled ? " hd-node__when--live" : ""}`}>{when}</span>
          </button>
        );
      })}
    </div>
  );
};

export default AgentDial;
