"use client";

// The desktop's LinkedIn and Email messaging page (DashboardPage/components/MessagingPanel), read-only: messages grouped by whether they are scheduled, sent or waiting. Unlike the desktop it lists them even when auto-send is on, because seeing them is the point of the web view.
import { useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";
import { useResource } from "../hooks/useResource.js";
import { getOutreach, getPosts } from "../services/dashboardService.js";
import { useAgent } from "../components/DashboardShell.jsx";
import { MESSAGE_GROUPS, emailMessages, linkedinMessages } from "../rules.js";
import HeaderActions from "../desktop/components/HeaderActions.jsx";
import Button from "../desktop/components/ui/Button.jsx";
import "../desktop/components/ui/Button.css";
import Dialog from "../desktop/components/ui/Dialog.jsx";
import JobDetailsSidebar from "../desktop/pages/ApplicationPage/components/SidebarModal/SidebarModal.jsx";
import MessageCard from "./messaging/MessageCard.jsx";
import { messagingPanelStyles as styles } from "./messaging/styles.js";
import SwitchState from "./settings/SwitchState.jsx";

const STATUS_DOT = {
  "Message Scheduled": "#F59E0B",
  "Message Sent": "#22C55E",
  "Not Scheduled": "#F43F5E",
};

const missingText = { fontStyle: "italic", color: "var(--hd-slate-400)" };

function SkeletonCards() {
  return [0, 1, 2].map((i) => <div key={i} className="hd-skeleton" style={{ height: "6.5rem", borderRadius: "var(--radius-md)" }} />);
}

function MessageSection({ status, items, loading, isExpanded, onToggle, isEmail, onOpen, onView }) {
  const [isHovered, setIsHovered] = useState(false);
  const dotColor = STATUS_DOT[status] || "#9CA3AF";

  return (
    <section style={styles.section}>
      <button
        type="button"
        onClick={onToggle}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        aria-expanded={isExpanded}
        style={{ ...styles.sectionHeader, ...(isHovered ? styles.sectionHeaderHover : {}) }}
      >
        <span style={{ ...styles.sectionChevron, ...(isExpanded ? styles.sectionChevronOpen : {}) }}>
          <ChevronRight size={14} />
        </span>
        <span style={{ ...styles.sectionDot, backgroundColor: dotColor }} />
        <span style={styles.sectionTitle}>{status}</span>
        <span style={styles.sectionCount}>{loading ? "…" : items.length}</span>
      </button>

      {isExpanded && (
        <div style={styles.sectionWrapper}>
          {/* Same inner container for cards and the empty box, so their edges line up. */}
          <div className="glassy-scrollbar" style={styles.scrollArea}>
            {loading ? (
              <div style={styles.cardList}><SkeletonCards /></div>
            ) : items.length > 0 ? (
              <div style={styles.cardList}>
                {items.map((m) => (
                  <MessageCard key={`${m.kind}-${m.id}`} message={m} isEmail={isEmail} onOpen={() => onOpen(m)} onView={() => onView(m)} />
                ))}
              </div>
            ) : (
              <div style={styles.emptySection}>No messages in this group.</div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

// The desktop's edit dialog in its "View message" form: the same fields, never editable.
function ViewMessageDialog({ item, isEmail, onClose }) {
  const box = { ...styles.textarea, ...styles.textareaDisabled, whiteSpace: "pre-wrap", overflowWrap: "anywhere", cursor: "default" };
  return (
    <Dialog.Root open={!!item} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Content style={styles.dialogContent}>
        <Dialog.Title>View message</Dialog.Title>
        <Dialog.Description>{item && `Viewing message for ${item.name} at ${item.company}.`}</Dialog.Description>

        {item && isEmail && (
          <div style={styles.fieldGroup}>
            <span style={styles.fieldLabel}>Subject</span>
            <div style={{ ...box, minHeight: "unset", padding: "0.5rem 0.75rem" }}>
              {item.subject || <span style={missingText}>The subject hasn&apos;t been synced from the desktop app.</span>}
            </div>
          </div>
        )}

        {item && (
          <div style={styles.fieldGroup}>
            <span style={styles.fieldLabel}>Message</span>
            <div style={box}>
              {item.body || <span style={missingText}>The message text hasn&apos;t been synced from the desktop app.</span>}
            </div>
          </div>
        )}

        <div style={styles.dialogFooter}>
          <Button variant="outline" size="md" onClick={onClose}>Close</Button>
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}

/** @param {{channel: "linkedin"|"email"}} props */
export function MessagingView({ channel }) {
  const isEmail = channel === "email";
  const platform = isEmail ? "Email" : "LinkedIn";
  const posts = useResource("posts", getPosts);
  const outreach = useResource("outreach", getOutreach);
  const agent = useAgent();
  const [selection, setSelection] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [expandedSections, setExpandedSections] = useState(() => Object.fromEntries(MESSAGE_GROUPS.map((s) => [s, true])));

  const messages = useMemo(() => {
    if (!posts.data) return null;
    return isEmail ? emailMessages(posts.data.posts) : linkedinMessages(posts.data.posts, outreach.data?.outreach || []);
  }, [posts.data, outreach.data, isEmail]);

  // Job Reach Out rows load separately; until they arrive the LinkedIn count would leave them out.
  const loading = !messages || (!isEmail && !outreach.data && !outreach.error);
  const isOn = agent?.data?.automationSwitches?.[isEmail ? "recruiterAutoEmail" : "linkedinAutoMessage"];

  // The job details panel reads posts, so a Job Reach Out message opens in the message view instead, as on the desktop.
  const openDetails = (m) => {
    if (m.kind === "post") setSelection({ kind: "post", id: m.id, title: m.company });
    else setViewing(m);
  };

  const toggleSection = (status) => setExpandedSections((prev) => ({ ...prev, [status]: !prev[status] }));

  return (
    <div style={styles.pageContainer}>
      <div style={styles.headerContainer}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.875rem" }}>
          <h1 style={styles.pageTitle}>{platform}</h1>
          <span style={styles.totalBadge}>{posts.error && !messages ? "—" : loading ? "…" : `${messages.length} Results`}</span>
        </div>
        <div style={styles.headerRight}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", ...styles.selectedCount }}>
            Auto-send
            <SwitchState checked={isOn} label={`Auto-send ${platform} messages`} />
          </span>
          <HeaderActions />
        </div>
      </div>

      {posts.error && !messages ? (
        <div role="alert" style={{ ...styles.toggleRow, marginTop: "0.5rem" }}>
          <div style={styles.toggleCopy}>
            <span style={styles.toggleLabel}>Couldn&apos;t load your messages</span>
            <span style={styles.toggleHint}>{posts.error}</span>
          </div>
          <Button variant="outline" size="sm" onClick={posts.reload}>Try again</Button>
        </div>
      ) : (
        <div style={styles.sectionsGroup}>
          {!isEmail && outreach.error && (
            // The post messages still list, so the missing Job Reach Out ones are named rather than silently left out.
            <div role="alert" style={styles.toggleRow}>
              <div style={styles.toggleCopy}>
                <span style={styles.toggleLabel}>Job Reach Out messages couldn&apos;t load</span>
                <span style={styles.toggleHint}>{outreach.error}</span>
              </div>
              <Button variant="outline" size="sm" onClick={outreach.reload}>Try again</Button>
            </div>
          )}
          {MESSAGE_GROUPS.map((status) => (
            <MessageSection
              key={status}
              status={status}
              items={messages ? messages.filter((m) => m.group === status) : []}
              loading={loading}
              isExpanded={expandedSections[status]}
              onToggle={() => toggleSection(status)}
              isEmail={isEmail}
              onOpen={openDetails}
              onView={setViewing}
            />
          ))}
        </div>
      )}

      <ViewMessageDialog item={viewing} isEmail={isEmail} onClose={() => setViewing(null)} />
      <JobDetailsSidebar selection={selection} onClose={() => setSelection(null)} />
    </div>
  );
}
