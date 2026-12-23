"use client";

// The desktop's Schedule page for the web: the agent dial, automation drawers and live strip, fed by the desktop's heartbeat and read-only.
import { useCallback, useEffect, useMemo, useState } from "react";
import { CircleAlert } from "lucide-react";
import { useAuth } from "@/features/auth/context/AuthContext";
import { useAgent } from "../components/DashboardShell.jsx";
import Button from "../desktop/components/ui/Button.jsx";
import { agentPresence, flowState as ruleFlowState } from "../rules.js";
import AgentDial from "./schedule/AgentDial.jsx";
import AutomationPanel from "./schedule/AutomationPanel.jsx";
import LiveActivityBar from "./schedule/LiveActivityBar.jsx";
import PowerButton from "./schedule/PowerButton.jsx";
import { FLOWS, flowByKey, flowOfTask } from "./schedule/flows.js";
import "./schedule/SchedulePage.css";

/** Each automation as the dial reads it (desktop useScheduleData's flowState), from the rules' web schedule state. */
function dialFlowState(agent, paid, now) {
  const out = {};
  for (const flow of FLOWS) {
    const s = ruleFlowState(flow.key, agent, { paid, now });
    const row = agent?.schedule?.[flow.key];
    const rawNext = row?.nextRunAt ? new Date(row.nextRunAt).getTime() : null;
    out[flow.key] = {
      running: s.running,
      nextRunAt: s.nextRunAt,
      lastRunAt: s.lastRunAt,
      switchedOff: s.on === false,
      // The desktop leaves out an automation whose task rows it could not read, as its own dial reads "Unavailable".
      unavailable: !row,
      freeTierGated: !s.running && s.nextRunAt != null && s.nextRunAt !== rawNext,
    };
  }
  return out;
}

const Message = ({ icon, title, copy, action }) => (
  <div className="hd-viewer__stage hd-viewer__stage--empty" style={{ maxWidth: "36rem" }}>
    <div className="hd-viewer__placeholder">
      {icon}
      <p style={{ fontWeight: 600 }}>{title}</p>
      {copy && <p className="hd-viewer__hint">{copy}</p>}
      {action}
    </div>
  </div>
);

export function ScheduleView() {
  const agent = useAgent();
  const { hasActiveSubscription } = useAuth();
  const [selectedKey, setSelectedKey] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  // Countdowns and the elapsed timer move every second without asking the server again.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const data = agent?.data;
  const online = agentPresence(data, now) === "online";
  const reported = !!data?.schedule && Object.keys(data.schedule).length > 0;
  // No report of the master switch reads as on, as on the desktop: showing a healthy agent as paused is the worse mistake.
  const automationEnabled = data?.masterSwitchOn !== false;
  const flowState = useMemo(() => dialFlowState(data, hasActiveSubscription, now), [data, hasActiveSubscription, now]);

  // A stale heartbeat never claims a run.
  const activeRun = online ? data?.activeRun ?? null : null;
  const activityLabel = online ? data?.activity || null : null;
  const runningFlowKey = flowOfTask(activeRun?.automationTask)?.key || FLOWS.find((f) => flowState[f.key]?.running)?.key || null;

  const selectedFlow = useMemo(() => flowByKey(selectedKey), [selectedKey]);
  const runningFlow = useMemo(() => flowByKey(runningFlowKey), [runningFlowKey]);
  const switchedOnCount = FLOWS.filter((f) => !flowState[f.key]?.switchedOff).length;
  const handleSelect = useCallback((key) => setSelectedKey(key ?? null), []);

  const header = (
    <header className="hd-schedule__head">
      <div>
        <h1 className="hd-schedule__title">Schedule</h1>
        <p className="hd-schedule__subtitle">
          {!reported
            ? "When each automation runs next, and what is running now."
            : runningFlow
              ? `${runningFlow.label} is running right now.`
              : automationEnabled
                ? "Your agent runs each automation on its own cadence."
                : "Automation is paused — nothing new will start."}
        </p>
      </div>
      {reported && (
        <div className={`hd-master${automationEnabled ? "" : " hd-master--paused"}`}>
          <div className="hd-master__text">
            <span className="hd-master__label">All automations</span>
            <span className="hd-master__sub">
              {automationEnabled ? `${switchedOnCount} of ${FLOWS.length} on` : "Paused · nothing new will start"}
            </span>
          </div>
          <PowerButton
            state={!automationEnabled ? "off" : runningFlow ? "running" : "on"}
            accent={runningFlow?.accent}
            tone={automationEnabled ? undefined : "warning"}
            label="All automations"
          />
        </div>
      )}
    </header>
  );

  if (!data) {
    return (
      <div className="hd-schedule">
        {header}
        <div className="hd-schedule__stage">
          {agent?.error ? (
            <Message
              icon={<CircleAlert size={23} />}
              title="Schedule unavailable"
              copy={agent.error}
              action={<Button variant="outline" size="sm" onClick={agent.reload}>Try again</Button>}
            />
          ) : (
            <div className="hd-skeleton" style={{ width: "min(36rem, 80%)", aspectRatio: "1", borderRadius: "50%" }} aria-label="Loading schedule" />
          )}
        </div>
      </div>
    );
  }

  if (!reported) {
    return (
      <div className="hd-schedule">
        {header}
        <div className="hd-schedule__stage">
          <Message
            title="No schedule reported yet"
            copy="Update the HireDue desktop app and keep it open: it reports its schedule every 30 seconds, and it shows up here."
          />
        </div>
      </div>
    );
  }

  return (
    <div className="hd-schedule">
      {header}

      {agent.error && (
        <div className="hd-drawer__note hd-drawer__note--warning" role="alert">
          <CircleAlert size={16} aria-hidden="true" />
          <div>Couldn&rsquo;t refresh the schedule ({agent.error}). Showing the last report.</div>
        </div>
      )}

      <div className="hd-schedule__stage">
        <AgentDial
          flowState={flowState}
          runningFlowKey={runningFlowKey}
          automationEnabled={automationEnabled}
          online={online}
          activityLabel={activityLabel}
          selectedKey={selectedKey}
          onSelect={handleSelect}
          now={now}
        />

        {selectedFlow && (
          <AutomationPanel
            flow={selectedFlow}
            state={flowState[selectedFlow.key]}
            activeRun={activeRun}
            activityLabel={activityLabel}
            isRunning={selectedFlow.key === runningFlowKey || !!flowState[selectedFlow.key]?.running}
            now={now}
            automationEnabled={automationEnabled}
            recentRuns={data.recentRuns}
            onClose={() => setSelectedKey(null)}
          />
        )}
      </div>

      <LiveActivityBar
        flow={runningFlow}
        activeRun={activeRun}
        activityLabel={activityLabel}
        automationEnabled={automationEnabled}
        online={online}
        lastSeenAt={data.lastSeenAt}
        now={now}
      />
    </div>
  );
}
