// A saved value drawn in the desktop's labelled input, without being an input: the web shows Settings, it never edits them.
import "../../desktop/components/ui/Input.css";
import "./Settings.css";

const isBlank = (v) => v == null || (typeof v === "string" && v.trim() === "");

/**
 * @param {{ label?: string, value: React.ReactNode, multiline?: boolean, empty?: string, className?: string, style?: object }} props
 */
export default function Field({ label, value, multiline = false, empty = "Not set", className = "", style }) {
  return (
    <div className={`ui-input__root ${className}`.trim()} style={style}>
      {label && <span className="ui-input__label">{label}</span>}
      <div className="ui-input__wrapper">
        <div className={`ui-input__control hd-ro-value${multiline ? " hd-ro-value--multiline" : ""}`}>
          {isBlank(value) ? <span className="hd-ro-value--empty">{empty}</span> : value}
        </div>
      </div>
    </div>
  );
}

/** The desktop's form card header (styles/formFields.css .hd-form-head): icon tile, title and hint. */
export function FormHead({ icon: Icon, title, hint, aside }) {
  return (
    <div className="hd-form-head">
      <span className="hd-form-head__icon">
        <Icon size="1.35rem" strokeWidth={1.8} aria-hidden="true" />
      </span>
      <div className="hd-form-head__text" style={{ flex: 1 }}>
        <h3 className="hd-form-head__title">{title}</h3>
        {hint && <p className="hd-form-head__hint">{hint}</p>}
      </div>
      {aside}
    </div>
  );
}

/** Dates are stored as timestamps; the desktop's date inputs show the day only. */
export function formatDay(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

/** Skills, locations and similar lists are stored as text that is sometimes a JSON list and sometimes comma-separated. */
export function asList(value) {
  if (value == null || value === "") return [];
  if (Array.isArray(value)) return value.map((v) => (typeof v === "string" ? v : v?.name || v?.skill || JSON.stringify(v)));
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.map((v) => (typeof v === "string" ? v : v?.name || v?.skill || JSON.stringify(v)));
  } catch {
    // Not JSON: comma-separated text.
  }
  return String(value).split(",").map((s) => s.trim()).filter(Boolean);
}
