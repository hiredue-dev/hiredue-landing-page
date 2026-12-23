// The desktop Schedule page's power switch, as a state indicator only: the web cannot switch automations on or off.
import { Activity, Power, PowerOff } from "lucide-react";

const ICONS = { running: Activity, on: Power, off: PowerOff };
const STATE_WORDS = { running: "running", on: "on", off: "off" };

/** Running (spinning arc), on (filled) or off (outlined); `tone="warning"` is the master switch's paused look. */
const PowerButton = ({ state, label, accent, tone }) => {
  const Icon = ICONS[state];
  return (
    <span
      role="img"
      className={`hd-power hd-power--${state}${tone ? ` hd-power--${tone}` : ""}`}
      style={accent ? { "--power-accent": accent } : undefined}
      aria-label={`${label}: ${STATE_WORDS[state]}`}
      title="Switch this in the desktop app"
    >
      {state === "running" && <span className="hd-power__arc" aria-hidden="true" />}
      <Icon size={18} aria-hidden="true" />
    </span>
  );
};

export default PowerButton;
