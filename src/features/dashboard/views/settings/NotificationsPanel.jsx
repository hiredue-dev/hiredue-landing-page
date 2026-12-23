"use client";

// The desktop's Settings → Notifications tab (NotificationsPanel), read-only: which notification emails HireDue sends.
import { CalendarDays, CreditCard, Lightbulb, ListChecks, LoaderCircle, Mail, Newspaper, TriangleAlert } from "lucide-react";
import { useAuth } from "@/features/auth/context/AuthContext";
import { useResource } from "../../hooks/useResource.js";
import { getNotificationPreferences } from "../../services/dashboardService.js";
import Button from "../../desktop/components/ui/Button.jsx";
import { styles } from "./styles.js";
import { profileSetupStyles as styles2 } from "./profileSetupStyles.js";
import SwitchState from "./SwitchState.jsx";

// Ids are the backend's category names (NOTIFICATION_CATEGORIES in hiredue-backend).
const CATEGORIES = [
  { id: "alerts", icon: TriangleAlert, title: "Agent alerts", description: "When something stops your agent, like a disconnected account or a failed run." },
  { id: "wins", icon: CalendarDays, title: "Daily digest", description: "A daily summary of your agent's progress." },
  { id: "onboarding", icon: ListChecks, title: "Getting-started reminders", description: "Nudges to finish setting up your agent." },
  { id: "tips", icon: Lightbulb, title: "Tips", description: "Ways to get more out of HireDue." },
  { id: "product", icon: Newspaper, title: "Product news", description: "New features and changes to HireDue." },
  { id: "billing", icon: CreditCard, title: "Billing and payments", description: "Receipts and payment problems, so a lapsed plan never catches you out.", alwaysOn: true },
];

const rowStyle = (dimmed) => ({ ...styles.flowControlRow, opacity: dimmed ? 0.55 : 1, transition: "opacity 160ms ease-out" });

const alwaysOnBadge = {
  marginLeft: "0.625rem",
  padding: "0.15rem 0.6rem",
  borderRadius: "999px",
  fontSize: "0.95rem",
  fontWeight: 500,
  verticalAlign: "middle",
  color: "var(--hd-slate-500)",
  backgroundColor: "var(--hd-gray-100)",
};

const divider = { height: 0, borderTop: "0.0625rem solid var(--color-border-default, var(--hd-gray-200))", margin: "0.5rem 0 0.25rem" };

// The desktop's "Desktop notifications" card is a setting of one computer and never reaches the backend, so only the email card is shown.
export default function NotificationsPanel() {
  const { user } = useAuth();
  const prefs = useResource("notification-preferences", getNotificationPreferences, { refreshMs: 0 });
  const email = prefs.data?.email;

  return (
    <div style={styles2.formCard}>
      <div style={styles.cardHeader}>
        <div>
          <h2 style={styles.cardTitle}>Email notifications</h2>
          <p style={styles.cardSubtitle}>
            Which emails HireDue sends {user?.email ? <>to <strong style={{ fontWeight: 600, color: "var(--hd-slate-700)" }}>{user.email}</strong></> : "you"}.
          </p>
        </div>
      </div>

      {!prefs.data && !prefs.error && (
        <div role="status" style={{ display: "flex", alignItems: "center", gap: "0.75rem", padding: "1.5rem 0", ...styles.flowControlDesc }}>
          <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
          Loading your email settings…
        </div>
      )}

      {!prefs.data && prefs.error && (
        <div role="alert" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1.5rem", padding: "1rem 0" }}>
          <span style={styles.flowControlDesc}>Couldn&apos;t load your email settings: {prefs.error}</span>
          <Button variant="outline" size="sm" onClick={prefs.reload}>Try again</Button>
        </div>
      )}

      {prefs.data && !email && <p style={styles.flowControlDesc}>The server didn&apos;t return your email settings.</p>}

      {email && (
        <div>
          <div style={styles.flowControlRow}>
            <div style={styles.flowIcon}><Mail size={20} /></div>
            <div style={styles.flowControlContent}>
              <div style={styles.flowControlInfo}>
                <span style={styles.flowControlTitle}>Send me email notifications</span>
                <span style={styles.flowControlDesc}>
                  {email.enabled
                    ? "You'll get the emails switched on below."
                    : "Only billing and payment emails will reach you. Your choices below are kept for when you turn this back on."}
                </span>
              </div>
              <SwitchState checked={email.enabled} label="Send me email notifications" />
            </div>
          </div>

          <div style={divider} />

          {CATEGORIES.map(({ id, icon: Icon, title, description, alwaysOn }) => {
            const on = alwaysOn || !(email.mutedCategories || []).includes(id);
            const dimmed = !alwaysOn && !email.enabled;
            return (
              <div key={id} style={rowStyle(dimmed)}>
                <div style={styles.flowIcon}><Icon size={20} /></div>
                <div style={styles.flowControlContent}>
                  <div style={styles.flowControlInfo}>
                    <span style={styles.flowControlTitle}>
                      {title}
                      {alwaysOn && <span style={alwaysOnBadge}>Always on</span>}
                    </span>
                    <span style={styles.flowControlDesc}>{description}</span>
                  </div>
                  <SwitchState checked={on} label={`${title} emails`} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
