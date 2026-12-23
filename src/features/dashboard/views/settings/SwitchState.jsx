// The desktop's Switch drawn as a picture of its state: shows on or off, cannot be flipped, and says so when the state is unknown.

const track = {
  position: "relative",
  display: "inline-flex",
  alignItems: "center",
  width: "2.5rem",
  height: "1.5rem",
  borderRadius: "9999px",
  backgroundColor: "var(--hd-slate-300)",
  flexShrink: 0,
};

const trackOn = { backgroundColor: "var(--color-brand-primary, #4055f5)" };

const thumb = {
  display: "block",
  width: "1.25rem",
  height: "1.25rem",
  backgroundColor: "var(--hd-white)",
  borderRadius: "50%",
  boxShadow: "0 1px 2px rgba(0, 0, 0, 0.15)",
  transform: "translateX(0.125rem)",
};

const thumbOn = { transform: "translateX(1.125rem)" };

const caption = {
  fontSize: "0.8125rem",
  fontWeight: 600,
  color: "var(--color-content-secondary)",
  minWidth: "1.75rem",
};

/** @param {{ checked: boolean | null | undefined, label: string, dimmed?: boolean }} props */
export default function SwitchState({ checked, label, dimmed = false }) {
  if (checked == null) {
    return <span style={{ ...caption, whiteSpace: "nowrap" }}>Not reported</span>;
  }
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", opacity: dimmed ? 0.5 : 1, flexShrink: 0 }}>
      <span style={caption}>{checked ? "On" : "Off"}</span>
      <span role="img" aria-label={`${label}: ${checked ? "on" : "off"}`} style={{ ...track, ...(checked ? trackOn : null) }}>
        <span style={{ ...thumb, ...(checked ? thumbOn : null) }} />
      </span>
    </span>
  );
}
