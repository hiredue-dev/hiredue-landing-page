"use client";

// The desktop's Settings page (pages/Settings/Settings.jsx), read-only: six sections switched from the floating dock, showing what the desktop app is set up with.
import { useState } from "react";
import { Bell, CreditCard, Plug, SendIcon, SlidersHorizontal, UserRound } from "lucide-react";
import { useResource } from "../hooks/useResource.js";
import { getProfile } from "../services/dashboardService.js";
import PageDock from "../desktop/components/PageDock.jsx";
import Button from "../desktop/components/ui/Button.jsx";
import { styles } from "./settings/styles.js";
import { profileSetupStyles as styles2 } from "./settings/profileSetupStyles.js";
import ConnectorsPanel from "./settings/ConnectorsPanel.jsx";
import PersonalInfoPanel from "./settings/PersonalInfoPanel.jsx";
import PreferencesPanel from "./settings/PreferencesPanel.jsx";
import EasyApplyPanel from "./settings/EasyApplyPanel.jsx";
import NotificationsPanel from "./settings/NotificationsPanel.jsx";
import SubscriptionPanel from "./settings/SubscriptionPanel.jsx";
import "./settings/Settings.css";

const tabs = [
  { id: "connectors", label: "Connectors", icon: Plug },
  { id: "info", label: "Personal info", icon: UserRound },
  { id: "preferences", label: "Preferences", icon: SlidersHorizontal },
  { id: "easyApply", label: "Easy Apply", icon: SendIcon },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "subscriptions", label: "Subscription", icon: CreditCard },
];

const panelStyle = { width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: "1.25rem", paddingTop: "1.25rem" };

// The four profile-backed tabs share one read; a failure there is said, not shown as an empty profile.
function ProfileTab({ profile, children }) {
  if (profile.error && !profile.data) {
    return (
      <div role="alert" style={{ ...styles2.formCard, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <span style={styles.flowControlDesc}>Couldn&apos;t load your settings: {profile.error}</span>
        <Button variant="outline" size="sm" onClick={profile.reload}>Try again</Button>
      </div>
    );
  }
  if (!profile.data) {
    return <p style={{ padding: "3rem", textAlign: "center", color: "var(--color-content-secondary)" }}>Loading your settings…</p>;
  }
  return children(profile.data);
}

export function SettingsView() {
  const [activeTab, setActiveTab] = useState("connectors");
  const profile = useResource("profile", getProfile);

  return (
    // Height-constrained like the desktop: the tab content scrolls inside, which keeps the dock pinned to the bottom.
    <div style={{ ...styles.pageContainer, position: "relative", height: "100%", minHeight: 0, overflow: "hidden", padding: 0 }}>
      {/* No page title: the dock at the bottom names the section. */}
      <div
        className="profile-setup-shell glassy-scrollbar"
        style={{ ...styles2.shell, flex: 1, minHeight: 0, overflowY: "auto", maxWidth: "100%", padding: "2.34375rem 2.34375rem 8rem" }}
      >
        <div style={panelStyle}>
          {activeTab === "connectors" && <ProfileTab profile={profile}>{(data) => <ConnectorsPanel profile={data} />}</ProfileTab>}
          {activeTab === "info" && <ProfileTab profile={profile}>{(data) => <PersonalInfoPanel profile={data} />}</ProfileTab>}
          {activeTab === "preferences" && <ProfileTab profile={profile}>{(data) => <PreferencesPanel profile={data} />}</ProfileTab>}
          {activeTab === "easyApply" && <ProfileTab profile={profile}>{(data) => <EasyApplyPanel profile={data} />}</ProfileTab>}
          {activeTab === "notifications" && <NotificationsPanel />}
          {activeTab === "subscriptions" && <SubscriptionPanel />}
        </div>
      </div>

      <PageDock items={tabs.map((t) => ({ key: t.id, label: t.label, icon: t.icon }))} value={activeTab} onChange={setActiveTab} />
    </div>
  );
}
