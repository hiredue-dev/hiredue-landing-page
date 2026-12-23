// The desktop Schedule page's bottom strip: what the agent is doing right now, from its last heartbeat.
import { LIVE_COUNTERS } from "../../rules.js";
import { DEFAULT_ACTIVITY_LABEL, formatElapsed, formatWhen, runElapsedMs } from "./flows.js";

const Idle = ({ stage, detail }) => (
  <div className="hd-live hd-live--idle" role="status">
    <span className="hd-live__pip" aria-hidden="true" />
    <div className="hd-live__text">
      <p className="hd-live__stage">{stage}</p>
      <p className="hd-live__counters">{detail}</p>
    </div>
  </div>
);

/** "Watch live" is left out: the screencast comes from the desktop's own browser. */
const LiveActivityBar = ({ flow, activeRun, activityLabel, automationEnabled, online, lastSeenAt, now }) => {
  // Offline first: a stale heartbeat cannot say the agent is idle, paused or running now.
  if (!online) {
    return (
      <Idle
        stage="Desktop app is offline"
        detail={`Last reported ${formatWhen(lastSeenAt)}. Automations only run while it is open, so the times above may have passed.`}
      />
    );
  }

  if (!automationEnabled) {
    return <Idle stage="Automation is paused" detail="Turn it back on in the desktop app to resume the schedule." />;
  }

  if (!flow || !activeRun) {
    return <Idle stage="Agent is idle" detail="Waiting for the next scheduled run." />;
  }

  const summary = activeRun.summary || {};
  const counters = LIVE_COUNTERS.filter((c) => Number(summary[c.key]) > 0)
    .map((c) => `${summary[c.key]} ${c.label}`)
    .join(" · ");
  const elapsed = activeRun.startedAt ? formatElapsed(runElapsedMs(activeRun, now)) : null;

  return (
    <div className="hd-live" role="status">
      <span className="hd-live__pip" aria-hidden="true" />
      <div className="hd-live__text">
        <p className="hd-live__stage">
          {flow.label} · {activityLabel || DEFAULT_ACTIVITY_LABEL}
        </p>
        <p className="hd-live__counters">
          {counters || "Just started"}
          {elapsed ? ` · running ${elapsed}` : ""}
        </p>
      </div>
    </div>
  );
};

export default LiveActivityBar;
