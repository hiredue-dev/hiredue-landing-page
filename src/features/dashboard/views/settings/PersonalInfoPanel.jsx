"use client";

// The desktop's Settings → Personal info tab (ProfileSetup PersonalInfo, Education and ExternalLinks in Settings mode), read-only.
import { useState } from "react";
import { GraduationCap, Link2, User } from "lucide-react";
import { profileSetupStyles as styles2 } from "./profileSetupStyles.js";
import Field, { FormHead, formatDay } from "./Field.jsx";
import { capitalize } from "../../rules.js";

// The desktop's Education entry pills.
const pillStyle = {
  display: "inline-flex",
  alignItems: "center",
  gap: "0.75rem",
  padding: "0.75rem 1.125rem",
  borderRadius: "93.6563rem",
  border: "1px solid var(--color-border-default)",
  backgroundColor: "var(--color-input)",
  color: "var(--color-content-secondary)",
  cursor: "pointer",
  fontSize: "1.2188rem",
  fontWeight: 500,
  fontFamily: "inherit",
};

const pillActiveStyle = {
  backgroundColor: "var(--hd-black-strong)",
  color: "var(--color-surface-elevated)",
  border: "1px solid var(--hd-black-strong)",
};

const emptyNote = { margin: 0, color: "var(--color-content-secondary)" };

// Country is stored as an ISO code; the desktop's picker shows the country's name.
function countryName(iso) {
  if (!iso) return null;
  try {
    return new Intl.DisplayNames(undefined, { type: "region" }).of(String(iso).toUpperCase()) || iso;
  } catch {
    return iso;
  }
}

function PersonalInfo({ user }) {
  return (
    <div className="hd-form" style={styles2.itemsContainer}>
      <FormHead icon={User} title="Personal Information" hint="How employers reach you on applications we send." />
      <div className="hd-form-grid">
        <Field label="Full Name" value={user.fullName} />
        <Field label="Email" value={user.email} />
        <Field label="Phone" value={user.phoneNumber} />
        <Field label="Location" value={user.currentLocation} />
        <Field label="Country you're looking for jobs in" value={countryName(user.country)} />
      </div>
    </div>
  );
}

function Education({ educations }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = educations[Math.min(activeIndex, educations.length - 1)];
  return (
    <div className="hd-form" style={styles2.itemsContainer}>
      <FormHead icon={GraduationCap} title="Education" hint="Used to answer degree and qualification questions on applications." />
      {!active ? (
        <p style={emptyNote}>No education added yet.</p>
      ) : (
        <>
          <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "0.9375rem" }}>
            {educations.map((edu, index) => (
              <button
                key={edu.id || index}
                type="button"
                style={{ ...pillStyle, ...(edu === active ? pillActiveStyle : {}) }}
                onClick={() => setActiveIndex(index)}
              >
                {edu.institutionName?.trim() || `Education ${index + 1}`}
              </button>
            ))}
          </div>
          <div className="hd-form-grid">
            <Field label="Institution Name" value={active.institutionName} />
            <Field label="Institution Type" value={active.institutionType} />
            <Field label="Location" value={active.location} />
            <Field label="Degree" value={active.degree} />
            <Field label="Field of Study" value={active.fieldsOfStudy} />
            <Field label="Specialization" value={active.specialization} />
            <Field label="Start Date" value={formatDay(active.startDate)} />
            <Field label="End Date" value={active.isCurrent ? "Currently studying here" : formatDay(active.endDate)} />
            <Field label="Grade Type" value={active.gradeType} empty="Not specified" />
            <Field label="Grade Value" value={active.gradeValue == null ? null : String(active.gradeValue)} empty="Not specified" />
          </div>
        </>
      )}
    </div>
  );
}

function ExternalLinks({ links }) {
  return (
    <div className="hd-form" style={styles2.itemsContainer}>
      <FormHead icon={Link2} title="External Links" hint="Portfolio, GitHub or LinkedIn URLs to attach to applications." />
      {links.length === 0 ? (
        <p style={emptyNote}>No links added yet.</p>
      ) : (
        links.map((link, index) => (
          <div key={link.id || index} className="hd-form-grid">
            <Field label="Link Type" value={capitalize(link.platformName)} />
            <Field
              label="Link URL"
              value={
                link.platformLink && (
                  <a href={link.platformLink} target="_blank" rel="noopener noreferrer" style={{ color: "var(--color-brand-primary)" }}>
                    {link.platformLink}
                  </a>
                )
              }
            />
          </div>
        ))
      )}
    </div>
  );
}

/** @param {{ profile: object }} props The getProfile payload. */
export default function PersonalInfoPanel({ profile }) {
  return (
    <>
      <form style={styles2.formCard} onSubmit={(e) => e.preventDefault()}>
        <PersonalInfo user={profile.user || {}} />
      </form>
      <form style={styles2.formCard} onSubmit={(e) => e.preventDefault()}>
        <Education educations={profile.educations || []} />
      </form>
      <form style={styles2.formCard} onSubmit={(e) => e.preventDefault()}>
        <ExternalLinks links={profile.links || []} />
      </form>
    </>
  );
}
