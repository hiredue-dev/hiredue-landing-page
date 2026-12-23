"use client";

// The desktop's Settings → Easy Apply tab (EasyApplySetupForm in page mode, then the Workday sign-in card), read-only and with no password shown.
import { useResource } from "../../hooks/useResource.js";
import { getMailSettings } from "../../services/dashboardService.js";
import { styles } from "./styles.js";
import { profileSetupStyles as styles2 } from "./profileSetupStyles.js";
import Field, { formatDay } from "./Field.jsx";

// The desktop form's sections and labels (EasyApplySetupForm), in its order; each row is one grid line.
const SECTIONS = [
  { title: "Profile", rows: [[["jobProfile", "Job profile"], ["email", "Email for Easy Apply"]], [["phoneCountryCode", "Phone country code"], ["phone", "Phone number"]], [["noticePeriod", "Notice period (days)"], ["dateOfBirth", "Date of birth"]]] },
  { title: "Location", rows: [[["country", "Country (where you want to apply)"]], [["address", "Address"]], [["city", "City"], ["state", "State"], ["zip", "ZIP"]]] },
  { title: "Work preferences", rows: [[["defaultYearsExperience", "Years of experience"], ["availableStartDate", "Available start date"]], [["workAuthorized", "Work authorized"], ["requiresSponsorship", "Requires sponsorship"], ["securityClearance", "Security clearance"]], [["willingToRelocate", "Willing to relocate"], ["willingRemote", "Open to remote"], ["willingOnsite", "Open to onsite"]]] },
  { title: "Compensation", rows: [[["expectedSalary", "Expected (yearly)"], ["currentSalary", "Current (yearly)"]]] },
  { title: "Education", rows: [[["highestEducation", "Highest education"], ["school", "School"]], [["gpa", "GPA"], ["tierOneInstitution", "Tier-one institution"], ["completedBachelorsDegree", "Completed bachelor's"]], [["promoted", "Promoted in current role"], ["howDidYouHear", "How did you hear"]]] },
  { title: "Diversity", rows: [[["gender", "Gender"], ["ethnicity", "Ethnicity"]], [["veteranStatus", "Veteran status"], ["disabilityStatus", "Disability status"], ["hispanicLatino", "Hispanic / Latino"]]] },
];

const display = (key, value) => {
  if (value == null || value === "") return null;
  if (key === "dateOfBirth") return formatDay(value) || String(value);
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
};

function EasyApplyAnswers({ config, jobTitle }) {
  // India asks for a PIN code where other countries ask for a ZIP.
  const zipLabel = config.country === "India" ? "PIN code" : "ZIP";
  return (
    <div className="easy-apply-dialog__form easy-apply-dialog__form--page">
      {SECTIONS.map((section) => (
        <div key={section.title} className="easy-apply-dialog__section">
          <h3 className="easy-apply-dialog__section-title">{section.title}</h3>
          {section.rows.map((row) => (
            <div key={row.map(([k]) => k).join("-")} className={row.length > 1 ? `easy-apply-dialog__row easy-apply-dialog__row--${row.length}` : undefined}>
              {row.map(([key, label]) => (
                <div key={key} className="easy-apply-dialog__field">
                  <Field
                    label={key === "zip" ? zipLabel : label}
                    value={key === "jobProfile" ? jobTitle : display(key, config[key])}
                    empty="Not answered"
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

const workday = {
  wrap: {
    display: "flex", flexDirection: "column", gap: "0.5rem", padding: "0.85rem 0.95rem", borderRadius: "var(--radius-lg)",
    border: "0.0625rem solid var(--color-border-default)", background: "var(--color-surface-base)",
  },
  row: { display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" },
  label: { fontSize: "0.78rem", fontWeight: 600, color: "var(--color-content-secondary)", minWidth: "4.5rem" },
  value: {
    flex: "1 1 12rem", minWidth: 0, fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: "0.85rem",
    padding: "0.35rem 0.55rem", borderRadius: "var(--radius-md)", background: "var(--color-surface-elevated)",
    color: "var(--color-content-primary)", overflowWrap: "anywhere",
  },
  note: { flex: "1 1 12rem", minWidth: 0, fontSize: "0.85rem", color: "var(--color-content-secondary)" },
};

// The desktop shows the shared Workday password here; it lives only in the computer's secure store, so the web never has it.
function WorkdayCredentials() {
  const mail = useResource("mail-settings", getMailSettings, { refreshMs: 0 });
  const d = mail.data || {};
  const address = d.mailMode === "managed" ? d.address : d.effectiveRelayEmail;
  return (
    <div style={workday.wrap}>
      <div style={workday.row}>
        <span style={workday.label}>Email</span>
        {address ? (
          <code style={workday.value}>{address}</code>
        ) : (
          <span style={workday.note}>{mail.error ? `Couldn't load your HireDue address: ${mail.error}` : mail.data ? "No HireDue address yet." : "Loading…"}</span>
        )}
      </div>
      <div style={workday.row}>
        <span style={workday.label}>Password</span>
        <span style={workday.note}>Kept only on your computer. Open Settings → Easy Apply in the desktop app to see it.</span>
      </div>
    </div>
  );
}

/** @param {{ profile: object }} props The getProfile payload. */
export default function EasyApplyPanel({ profile }) {
  const autoApply = profile.autoApply;
  return (
    <>
      <div style={styles2.formCard}>
        <div style={styles.cardHeader}>
          <div>
            <h2 style={styles.cardTitle}>Easy Apply</h2>
            <p style={styles.cardSubtitle}>The details Easy Apply uses to answer screening questions on your behalf.</p>
          </div>
          {autoApply?.updatedAt && <span style={styles.cardSubtitle}>Updated {formatDay(autoApply.updatedAt)}</span>}
        </div>
        {!autoApply ? (
          <p style={{ margin: 0, color: "var(--color-content-secondary)" }}>Easy Apply isn&apos;t set up yet. Set it up in the desktop app and its answers show up here.</p>
        ) : !autoApply.config ? (
          <p style={{ margin: 0, color: "var(--color-content-secondary)" }}>Easy Apply is set up, but its answers couldn&apos;t be read.</p>
        ) : (
          <EasyApplyAnswers config={autoApply.config} jobTitle={profile.jobProfile?.jobTitle} />
        )}
      </div>

      <div style={styles2.formCard}>
        <div style={styles.cardHeader}>
          <div>
            <h2 style={styles.cardTitle}>Workday sign-in</h2>
            <p style={styles.cardSubtitle}>
              Workday makes every employer its own account, so HireDue signs up for each one under these details — the only way to reach those applications yourself.
            </p>
          </div>
        </div>
        <WorkdayCredentials />
      </div>
    </>
  );
}
