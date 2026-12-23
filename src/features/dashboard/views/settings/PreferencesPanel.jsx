"use client";

// The desktop's Settings → Preferences tab (components/JobProfile inline, with CandidateProfileEditor and its tabs), read-only.
import { useState } from "react";
import { Award, Briefcase, FileText, Folder, Star } from "lucide-react";
import { jobProfileStyles as styles } from "./jobProfileStyles.js";
import Field, { asList, formatDay } from "./Field.jsx";

const TABS = [
  { value: "Projects", icon: Folder },
  { value: "Experience", icon: Briefcase },
  { value: "Achievements", icon: Award },
  { value: "Resume", icon: FileText },
  { value: "Skills", icon: Star },
];

// The desktop's ui/Tabs look (Tabs.css), drawn inline: the web has no shared port of it.
const tabList = { position: "relative", display: "flex", gap: "0.25rem", borderBottom: "1px solid var(--color-border-default, var(--hd-slate-200))" };
const tabButton = {
  position: "relative", display: "inline-flex", alignItems: "center", gap: "0.5rem", background: "transparent", border: "none",
  font: "inherit", fontSize: "1.3125rem", fontWeight: 600, padding: "0.875rem 1rem", color: "var(--color-content-secondary, var(--hd-slate-500))",
  letterSpacing: "-0.005em", cursor: "pointer", opacity: 0.7, transition: "color 0.15s ease, opacity 0.15s ease",
};
const tabButtonActive = { color: "var(--hd-black)", opacity: 1 };
const tabIndicator = { position: "absolute", left: 0, right: 0, bottom: "-1px", height: "2px", borderRadius: "2px 2px 0 0", backgroundColor: "var(--color-brand-primary, #4055f5)" };

const emptyNote = { margin: 0, fontSize: "1rem", color: "var(--color-content-secondary)" };
const helpText = { margin: 0, fontSize: "var(--text-xs)", color: "var(--color-content-secondary)" };
const badge = {
  display: "inline-flex", alignItems: "center", padding: "0.125rem 0.625rem", borderRadius: "var(--radius-md)",
  fontSize: "0.8125rem", fontWeight: 500, backgroundColor: "var(--secondary, var(--hd-gray-100))", color: "var(--secondary-foreground, var(--hd-slate-900))",
};

function Badges({ items }) {
  if (!items.length) return null;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginTop: "0.5rem" }}>
      {items.map((item, i) => <span key={`${item}-${i}`} style={badge}>{item}</span>)}
    </div>
  );
}

function BasicInfo({ jobProfile: p }) {
  const locations = asList(p.preferredLocations);
  const blacklisted = asList(p.blacklistedCompanies);
  return (
    <div className="hd-form-grid hd-form-grid--3">
      <Field className="hd-form-grid__full" label="Desired job title" value={p.jobTitle} />
      <Field label="Years of experience" value={p.experienceInYears == null ? null : String(p.experienceInYears)} />
      <Field label="Job type" value={p.jobType} />
      <Field label="Current compensation (annual)" value={p.currentCompensation == null ? null : String(p.currentCompensation)} />
      <Field label="Compensation expected (annual)" value={p.expectedCompensation == null ? null : String(p.expectedCompensation)} />
      <div className="hd-form-grid__full" style={{ marginTop: "0.5rem" }}>
        <span className="ui-input__label">Preferred locations to apply in</span>
        <p style={helpText}>Where you&apos;ll apply for jobs. {locations.length ? "" : "None set, so your saved location is used."}</p>
        <Badges items={locations} />
      </div>
      <div className="hd-form-grid__full" style={{ marginTop: "0.5rem" }}>
        <span className="ui-input__label">Companies to never apply to</span>
        <p style={helpText}>
          Jobs at these companies are skipped, including their subsidiaries and recruiters hiring for them. {blacklisted.length ? "" : "None set."}
        </p>
        <Badges items={blacklisted} />
      </div>
    </div>
  );
}

// Projects and Experience pick one entry at a time with the desktop's pills.
function EntryPills({ entries, active, onPick, nameOf, pillStyle, activeStyle, rowStyle }) {
  return (
    <div style={rowStyle}>
      {entries.map((entry, index) => (
        <button key={entry.id || index} type="button" style={{ ...pillStyle, fontFamily: "inherit", ...(index === active ? activeStyle : {}) }} onClick={() => onPick(index)}>
          {nameOf(entry)?.trim() || `${index + 1}`}
        </button>
      ))}
    </div>
  );
}

function ProjectsTab({ projects }) {
  const [active, setActive] = useState(0);
  const project = projects[Math.min(active, projects.length - 1)];
  if (!project) return <div style={styles.projects.wrapper}><p style={emptyNote}>No projects added yet.</p></div>;
  return (
    <div style={styles.projects.wrapper}>
      <EntryPills
        entries={projects}
        active={projects.indexOf(project)}
        onPick={setActive}
        nameOf={(p) => p.projectName || `Project ${projects.indexOf(p) + 1}`}
        pillStyle={styles.projects.projectPill}
        activeStyle={styles.projects.projectPillActive}
        rowStyle={styles.projects.selectorRow}
      />
      <div style={styles.projects.formGrid}>
        <Field label="Project Name" value={project.projectName} />
        <Field label="Tech Stack" value={project.techStack} />
        <Field
          label="Demo Link"
          value={project.demoLink && <a href={project.demoLink} target="_blank" rel="noopener noreferrer" style={{ color: "var(--color-brand-primary)" }}>{project.demoLink}</a>}
        />
      </div>
      <Field label="Description" value={project.description} multiline />
    </div>
  );
}

function ExperienceTab({ experiences }) {
  const [active, setActive] = useState(0);
  const item = experiences[Math.min(active, experiences.length - 1)];
  if (!item) return <div style={styles.experience.wrapper}><p style={emptyNote}>No experience added yet.</p></div>;
  return (
    <div style={styles.experience.wrapper}>
      <EntryPills
        entries={experiences}
        active={experiences.indexOf(item)}
        onPick={setActive}
        nameOf={(e) => e.companyName || `Experience ${experiences.indexOf(e) + 1}`}
        pillStyle={styles.experience.itemPill}
        activeStyle={styles.experience.itemPillActive}
        rowStyle={styles.experience.selectorRow}
      />
      <div style={styles.experience.formGrid}>
        <Field label="Company Name" value={item.companyName} />
        <Field label="Job Title" value={item.jobTitle} />
        <Field label="Location" value={item.location} />
      </div>
      <div style={styles.experience.formGrid}>
        <Field label="Start Date" value={formatDay(item.startDate)} />
        <Field label="End Date" value={item.isCurrent ? "I currently work here" : formatDay(item.endDate)} />
      </div>
      <Field label="Description" value={item.description} multiline />
    </div>
  );
}

function AchievementsTab({ achievements }) {
  return (
    <div style={styles.projects.wrapper}>
      {achievements.length === 0 ? (
        <p style={emptyNote}>No achievements added yet.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {achievements.map((value, index) => (
            <Field key={index} label={`Achievement ${index + 1}`} value={value} />
          ))}
        </div>
      )}
    </div>
  );
}

function ResumeTab({ fileName }) {
  return (
    <div style={styles.projects.wrapper}>
      <Field label="Resume" value={fileName} empty="No resume uploaded" />
      <p style={{ ...helpText, marginTop: "0.5rem" }}>The resume file stays on your computer; open the desktop app to view or replace it.</p>
    </div>
  );
}

function SkillsTab({ skills }) {
  return (
    <div>
      {skills.length === 0 ? (
        <p style={emptyNote}>No skills added yet.</p>
      ) : (
        <div style={styles.skills.list}>
          {skills.map((skill, i) => <div key={`${skill}-${i}`} style={styles.addedSkill}>{skill}</div>)}
        </div>
      )}
    </div>
  );
}

/** @param {{ profile: object }} props The getProfile payload. */
export default function PreferencesPanel({ profile }) {
  const [activeTab, setActiveTab] = useState("Projects");
  const p = profile.jobProfile;
  const keywordCount = profile.searchKeywordCount;

  return (
    <div style={{ width: "76rem", maxWidth: "100%", display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div style={styles.inlineWrapper} className="job-profile-shell hd-form">
        <div style={{ ...styles.card, position: "relative", zIndex: 1 }}>
          <div style={{ ...styles.cardTopBar, position: "static" }}>
            <div style={styles.cardBrand}>
              <h2 style={styles.cardTitle}>Job Profile</h2>
            </div>
            {p && keywordCount != null && (
              <span style={{ fontSize: "var(--text-base)", color: "var(--color-content-secondary)" }}>
                {keywordCount} search keyword{keywordCount === 1 ? "" : "s"}
              </span>
            )}
          </div>

          {!p ? (
            <p style={emptyNote}>No job profile yet. Set one up in the desktop app and it shows up here.</p>
          ) : (
            <>
              <BasicInfo jobProfile={p} />

              <div style={{ marginTop: "2.25rem", marginBottom: "1.875rem", display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                <div role="tablist" style={tabList}>
                  {TABS.map(({ value, icon: Icon }) => (
                    <button
                      key={value}
                      type="button"
                      role="tab"
                      aria-selected={activeTab === value}
                      onClick={() => setActiveTab(value)}
                      style={{ ...tabButton, ...(activeTab === value ? tabButtonActive : null) }}
                    >
                      <Icon size="1.125rem" strokeWidth={2} color="var(--color-brand-primary)" aria-hidden="true" style={{ flexShrink: 0 }} />
                      {value}
                      {activeTab === value && <span style={tabIndicator} />}
                    </button>
                  ))}
                </div>
                <div role="tabpanel">
                  {activeTab === "Projects" && <ProjectsTab projects={profile.projects || []} />}
                  {activeTab === "Experience" && <ExperienceTab experiences={profile.experiences || []} />}
                  {activeTab === "Achievements" && <AchievementsTab achievements={asList(p.achievementDetails)} />}
                  {activeTab === "Resume" && <ResumeTab fileName={p.resumeFileName} />}
                  {activeTab === "Skills" && <SkillsTab skills={asList(p.skillDetails)} />}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
