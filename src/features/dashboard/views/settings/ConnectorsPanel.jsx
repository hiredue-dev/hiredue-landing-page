"use client";

// The desktop's Settings → Connectors tab (Settings.jsx + ConnectorsPanel.jsx), read-only: which accounts are connected and how each flow switch is set.
import { Briefcase, ExternalLink, LinkedinIcon, Mail, MessageSquare, Shield, Target } from "lucide-react";
import { useAgent } from "../../components/DashboardShell.jsx";
import Tooltip from "../../desktop/components/ui/Tooltip.jsx";
import { styles } from "./styles.js";
import SwitchState from "./SwitchState.jsx";

const s = {
  card: { display: "flex", flexDirection: "column", gap: "0.75rem", padding: "1.1rem 1.25rem" },
  cardTop: { display: "flex", alignItems: "center", gap: "0.75rem" },
  iconWrap: {
    width: "2.6rem", height: "2.6rem", borderRadius: "var(--radius-lg)", display: "grid", placeItems: "center",
    background: "var(--hd-white)", border: "0.0625rem solid var(--color-border-default)",
    color: "var(--color-brand-primary)", flexShrink: 0, fontWeight: 700, overflow: "hidden",
  },
  logo: { width: "100%", height: "100%", objectFit: "contain", padding: "0.3rem" },
  name: { margin: 0, fontSize: "1.08rem", fontWeight: 600, color: "var(--color-content-primary)" },
  hint: { margin: "0.15rem 0 0", fontSize: "0.88rem", color: "var(--color-content-secondary)", lineHeight: 1.45 },
  pill: {
    display: "inline-flex", alignItems: "center", gap: "0.4rem", padding: "0.3rem 0.65rem",
    borderRadius: "9999px", fontSize: "0.82rem", fontWeight: 600, whiteSpace: "nowrap",
  },
  pillDot: { width: "0.45rem", height: "0.45rem", borderRadius: "9999px" },
  actions: { display: "flex", gap: "0.6rem", flexWrap: "wrap", paddingTop: "0.25rem", borderTop: "0.0625rem solid var(--color-border-default)" },
  profileLink: { display: "inline-flex", alignItems: "center", gap: "0.35rem", paddingTop: "0.5rem", fontSize: "0.88rem", fontWeight: 600, color: "var(--color-brand-primary)" },
};

// The desktop's PORTALS config (hooks/usePortalConnection), minus the actions.
const PORTALS = {
  naukri: { name: "Naukri", logo: "/images/logos/naukri.png", hint: "Search Naukri jobs, check relevance, and one-click apply (answering screening chatbots) to matching roles." },
  foundit: { name: "Foundit", logo: "/images/logos/foundit.png", hint: "Search Foundit (formerly Monster) jobs, check relevance, and Quick Apply (one-click) to matching roles." },
  instahyre: { name: "Instahyre", logo: "/images/logos/instahyre.png", hint: "Works through your Instahyre Opportunities queue, checks relevance, and applies or marks each one Not interested." },
  monster: { name: "Monster", logo: "/images/logos/monster.svg", region: "US", hint: "Search Monster jobs, check relevance, and track Quick Apply matches across millions of listings." },
};

// The desktop's platformMarkets.cjs: the portals offered per country, in display order. An unknown country offers all of them, as there.
const SETTINGS_PORTALS = ["naukri", "foundit", "instahyre", "monster"];
const PORTAL_COUNTRIES = { naukri: ["IN"], foundit: ["IN"], instahyre: ["IN"], monster: ["US"] };
const isAvailable = (portal, country) => {
  const iso = String(country || "").trim().toUpperCase();
  return !iso || PORTAL_COUNTRIES[portal].includes(iso);
};

const SOON_CONNECTORS = [{ key: "indeed", name: "Indeed", hint: "Search Indeed jobs, check relevance, and apply where Easy Apply is available." }];

const RegionTag = ({ region }) => (
  <Tooltip.Root>
    <Tooltip.Trigger
      aria-label={`This platform is for ${region} only`}
      style={{
        padding: "0.15rem 0.5rem", borderRadius: "var(--radius-md)", fontSize: "0.72rem", lineHeight: "1rem",
        flexShrink: 0, fontWeight: 700, letterSpacing: "0.05em", color: "var(--hd-on-strong)", background: "var(--hd-brand)",
        boxShadow: "0 0.0625rem 0.25rem color-mix(in srgb, var(--hd-brand) 40%, transparent)", border: "none",
      }}
    >
      {region}
    </Tooltip.Trigger>
    <Tooltip.Content side="top">This platform is for {region} only</Tooltip.Content>
  </Tooltip.Root>
);

// The desktop's shared connector card: brand mark, name, what it does and a status pill. The action row is gone: connecting happens in the app.
export const ConnectorCard = ({ logo, icon, iconStyle, name, region, hint, note, statusText, statusColor, muted }) => (
  <div className={`rounded-lg border border-border bg-card ${muted ? "border-dashed" : "shadow-sm"}`} style={{ ...s.card, ...(muted ? { opacity: 0.7 } : null) }}>
    <div style={s.cardTop}>
      <span style={{ ...s.iconWrap, ...iconStyle }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a fixed-size brand mark, as on the desktop */}
        {logo ? <img src={logo} alt="" style={s.logo} /> : icon}
      </span>
      <div style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: "0.5rem" }}>
        <p style={{ ...s.name, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</p>
        {region && <RegionTag region={region} />}
      </div>
      {statusText && (
        <span style={{ ...s.pill, flexShrink: 0, color: statusColor, background: "transparent", border: `0.0625rem solid ${statusColor}` }}>
          <span style={{ ...s.pillDot, background: statusColor }} />
          {statusText}
        </span>
      )}
    </div>
    <p style={{ ...s.hint, margin: 0 }}>{hint}</p>
    {note}
  </div>
);

const ProfileLink = ({ credential }) =>
  credential?.userPlatformProfileUrl ? (
    <div style={s.actions}>
      <a href={credential.userPlatformProfileUrl} target="_blank" rel="noopener noreferrer" style={s.profileLink}>
        <ExternalLink size={14} aria-hidden="true" /> View profile
      </a>
    </div>
  ) : null;

// LinkedIn and Gmail read Active or Error from the saved sign-in, as the desktop's renderConnectionBox does without a live status.
const accountStatus = (credential) =>
  !credential
    ? { text: "Disconnected", color: "var(--hd-gray-400)" }
    : credential.isLoginSuccessful
      ? { text: "Active", color: "#10b981" }
      : { text: "Error", color: "#ef4444" };

const portalStatus = (credential) =>
  !credential
    ? { text: "Not connected", color: "#9ca3af" }
    : credential.isLoginSuccessful
      ? { text: "Active", color: "var(--color-success, #10b981)" }
      : { text: "Needs attention", color: "#ef4444" };

function FlowRow({ icon: Icon, title, description, checked }) {
  return (
    <div style={styles.flowControlRow}>
      <div style={styles.flowIcon}>
        <Icon size={20} />
      </div>
      <div style={styles.flowControlContent}>
        <div style={styles.flowControlInfo}>
          <span style={styles.flowControlTitle}>{title}</span>
          <span style={styles.flowControlDesc}>{description}</span>
        </div>
        <SwitchState checked={checked} label={title} />
      </div>
    </div>
  );
}

/** @param {{ profile: object }} props The getProfile payload. */
export default function ConnectorsPanel({ profile }) {
  const agent = useAgent();
  const switches = agent?.data?.automationSwitches;
  const credentials = profile.credentials || [];
  const credentialOf = (platform) => credentials.find((c) => String(c.platformName).toLowerCase() === platform) || null;
  const linkedin = credentialOf("linkedin");
  const gmail = credentialOf("gmail");
  const country = profile.user?.country;
  const autoApply = profile.autoApply;
  // The heartbeat's easyApply switch, else the saved config's master switch; neither known stays unknown.
  const autoEasyApply = switches?.easyApply ?? (autoApply ? !!autoApply.shouldEasyApply : null);

  return (
    <form style={{ width: "100%", maxWidth: "76rem", display: "flex", flexDirection: "column", gap: "1.25rem", padding: "0.5rem 0.25rem" }} onSubmit={(e) => e.preventDefault()}>
      <div style={styles.cardHeader}>
        <div>
          <h2 style={styles.cardTitle}>Connectors</h2>
          <p style={styles.cardSubtitle}>The accounts and job portals your agent works through, and which flows it runs automatically.</p>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(24rem, 1fr))", gap: "1rem" }}>
        <ConnectorCard
          icon={<LinkedinIcon size={20} />}
          iconStyle={{ color: "var(--hd-x-0a66c2)" }}
          name="LinkedIn"
          hint="Scan posts, send connection requests, and message recruiters automatically."
          statusText={accountStatus(linkedin).text}
          statusColor={accountStatus(linkedin).color}
          note={<ProfileLink credential={linkedin} />}
        />
        <ConnectorCard
          icon={<Mail size={20} />}
          iconStyle={{ color: "var(--hd-x-ea4335)" }}
          name="Gmail"
          hint="Email recruiters directly when an address is available on the posting."
          statusText={accountStatus(gmail).text}
          statusColor={accountStatus(gmail).color}
        />
        {SETTINGS_PORTALS.filter((p) => isAvailable(p, country)).map((p) => {
          const cfg = PORTALS[p];
          const credential = credentialOf(p);
          const status = portalStatus(credential);
          return (
            <ConnectorCard
              key={p}
              logo={cfg.logo}
              name={cfg.name}
              region={cfg.region}
              hint={cfg.hint}
              statusText={status.text}
              statusColor={status.color}
              note={<ProfileLink credential={credential} />}
            />
          );
        })}
        {SOON_CONNECTORS.map((c) => (
          <ConnectorCard
            key={c.key}
            muted
            icon={<Briefcase size={18} />}
            iconStyle={{ color: "var(--hd-gray-400)" }}
            name={c.name}
            hint={c.hint}
            statusText="Beta coming soon"
            statusColor="var(--hd-gray-400)"
          />
        ))}
      </div>

      <div>
        <h3 style={styles.flowControlsHeader}>Flow Controls</h3>
        {!switches && (
          <p style={{ ...styles.flowControlDesc, margin: "0 0 0.5rem" }}>
            {agent?.error ? `Couldn't load the switches: ${agent.error}` : "The desktop app hasn't reported its switches yet. Open it once and they show up here."}
          </p>
        )}
        <FlowRow
          icon={MessageSquare}
          title="Auto-message LinkedIn connections"
          description="Send messages to recruiters after they accept your connection request."
          checked={switches?.linkedinAutoMessage}
        />
        <FlowRow
          icon={Mail}
          title="Auto-email recruiters"
          description="Send emails to recruiters when their email address is available."
          checked={switches?.recruiterAutoEmail}
        />
        <FlowRow
          icon={Shield}
          title="Never contact people at my current company"
          description="Skip connection requests, messages and emails to anyone at the company marked as your current role in your profile."
          checked={switches?.avoidCurrentCompanyOutreach}
        />
        <FlowRow
          icon={Target}
          title="Auto Easy Apply"
          description={autoApply ? "Run the Easy Apply pipeline (scrape → relevance → apply) automatically." : "Set up Easy Apply in the desktop app to enable this."}
          checked={autoEasyApply}
        />
      </div>
    </form>
  );
}
