"use client";

// The desktop's Templates page (MessageTemplatesPage), read-only: each saved outreach template with its placeholders shown as the editor's chips.
import { useAgent } from "../components/DashboardShell.jsx";
import Button from "../desktop/components/ui/Button.jsx";
import { profileSetupStyles as styles2 } from "./settings/profileSetupStyles.js";

const CARDS = [
  {
    id: "linkedin",
    title: "LinkedIn message to people who post jobs",
    hint: "Sent once someone who posted a job accepts your connection request.",
    fields: [{ kind: "linkedinMessage", label: "Message", example: "Hi {{recipientFirstName}},\n\nI saw you're hiring for {{role}} at {{company}}.\n{{pitch}}\n\nI have attached my resume for your reference.\n{{candidateName}}" }],
  },
  {
    id: "email",
    title: "Email to recruiters",
    hint: "Sent when a job post includes an email address.",
    fields: [
      { kind: "emailSubject", label: "Subject", singleLine: true, example: "{{role}} application - {{candidateName}}" },
      { kind: "emailBody", label: "Body", example: "Hi {{recipientFirstName}},\n\nI came across your post about the {{role}} role at {{company}}.\n{{pitch}}\n\nMy resume: {{resumeLink}}\n\nBest regards,\n{{candidateName}}" },
    ],
  },
  {
    id: "referral",
    title: "Referral request from job pages",
    hint: "Sent to the person who posted a LinkedIn job, or to someone who works at the company.",
    fields: [{ kind: "referralMessage", label: "Message", example: "Hi {{recipientFirstName}},\n\nI'm interested in the {{role}} role at {{company}}.\n{{pitch}}\n\nI have attached my resume for your reference.\n{{candidateName}}" }],
  },
];

const PLACEHOLDER_LABELS = {
  recipientFirstName: "Recipient's first name",
  role: "Job title",
  company: "Hiring company",
  candidateName: "Your name",
  pitch: "AI-written lines on why you fit",
  resumeLink: "Your resume link",
};

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "0.625rem 0.75rem",
  fontSize: "0.875rem",
  fontFamily: "inherit",
  color: "var(--color-content-primary)",
  backgroundColor: "var(--hd-white)",
  border: "1px solid var(--hd-gray-300)",
  borderRadius: "var(--radius-md)",
  lineHeight: 1.5,
  whiteSpace: "pre-wrap",
  overflowWrap: "anywhere",
  margin: 0,
};

const labelStyle = { fontSize: "0.8125rem", fontWeight: 600, color: "var(--hd-slate-700)" };
const hintStyle = { fontSize: "0.875rem", color: "var(--color-content-secondary)", margin: 0 };

const chipStyle = {
  display: "inline-block",
  padding: "0 0.5rem",
  margin: "0 0.0625rem",
  fontSize: "0.8125rem",
  lineHeight: 1.6,
  color: "var(--color-brand-primary)",
  backgroundColor: "rgba(64, 85, 245, 0.08)",
  border: "1px solid rgba(64, 85, 245, 0.2)",
  borderRadius: "999px",
  whiteSpace: "nowrap",
};

const placeholderTextStyle = { color: "var(--hd-gray-400)" };

// Placeholders render as the editor's chips so a template reads the same as on the desktop; unknown names keep their raw token.
function TemplateText({ text }) {
  const parts = String(text).split(/(\{\{\s*[A-Za-z]+\s*\}\})/g);
  return parts.map((part, i) => {
    const name = /^\{\{\s*([A-Za-z]+)\s*\}\}$/.exec(part)?.[1];
    if (!name) return part;
    return (
      <span key={i} style={chipStyle} title={part}>
        {PLACEHOLDER_LABELS[name] || name}
      </span>
    );
  });
}

function TemplateField({ field, value }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.375rem" }}>
      <span style={labelStyle}>{field.label}</span>
      <div style={field.singleLine ? inputStyle : { ...inputStyle, minHeight: "10rem" }}>
        {value ? (
          <TemplateText text={value} />
        ) : (
          // An empty template is the AI's job; the editor says so in its placeholder, so the same words show here.
          <span style={placeholderTextStyle}>
            {field.singleLine ? `AI writes the subject. Example: ${field.example}` : `AI writes the whole message. Example:\n\n${field.example}`}
          </span>
        )}
      </div>
    </div>
  );
}

function TemplateCard({ card, saved }) {
  const hasTemplate = card.fields.some((f) => saved[f.kind]);
  return (
    <div style={{ ...styles2.formCard, maxWidth: "76rem", gap: "1rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
          <h3 style={{ margin: 0, fontSize: "1.125rem", fontWeight: 600, color: "var(--color-content-primary)" }}>{card.title}</h3>
          <p style={hintStyle}>{card.hint}</p>
        </div>
        <span style={{ ...hintStyle, whiteSpace: "nowrap", fontWeight: 500 }}>{hasTemplate ? "Using your template" : "AI writes it"}</span>
      </div>

      {card.fields.map((field) => (
        <TemplateField key={field.kind} field={field} value={saved[field.kind] || ""} />
      ))}
    </div>
  );
}

export function TemplatesView() {
  const agent = useAgent();
  const templates = agent?.data?.messageTemplates;

  return (
    <div style={{ padding: "1.5rem 1.75rem 3rem", display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ width: "76rem", maxWidth: "100%", display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        <header>
          <h1 style={{ margin: 0, fontSize: "1.625rem", lineHeight: 1.2, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--color-content-primary)" }}>Templates</h1>
          <p style={{ ...hintStyle, marginTop: "0.35rem" }}>
            The messages HireDue sends for you. Placeholders are filled in for each person, and the AI-written lines are where it explains why you fit that job. A template left empty means the AI writes the whole message. Edit them in the desktop app.
          </p>
        </header>
        {!agent?.data ? (
          agent?.error ? (
            <div role="alert" style={{ ...styles2.formCard, maxWidth: "76rem", flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <span style={hintStyle}>Couldn&apos;t load your templates: {agent.error}</span>
              <Button variant="outline" size="sm" onClick={agent.reload}>Try again</Button>
            </div>
          ) : (
            <p style={{ padding: "3rem", textAlign: "center", color: "var(--color-content-secondary)" }}>Loading your templates…</p>
          )
        ) : !templates ? (
          <p style={{ padding: "3rem", textAlign: "center", color: "var(--color-content-secondary)" }}>
            Your templates haven&apos;t been reported yet. Update the HireDue desktop app and open it once; they show up here.
          </p>
        ) : (
          CARDS.map((card) => <TemplateCard key={card.id} card={card} saved={templates} />)
        )}
      </div>
    </div>
  );
}
