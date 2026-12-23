"use client";

// The desktop's Inbox page for the web: the HireDue mailbox list and a reader, read-only (opening a mail here does not mark it read).
import { useCallback, useState } from "react";
import { CircleAlert, InboxIcon, MailIcon, RefreshCw } from "lucide-react";
import { useResource } from "../hooks/useResource.js";
import { getInbox, getInboxItem } from "../services/dashboardService.js";
import MailModeBar from "./inbox/MailModeBar.jsx";
import "./inbox/InboxPage.css";

const CATEGORY_LABEL = { otp: "OTP", test: "Test", recruiter: "Recruiter", other: "Mail" };
const Badge = ({ category }) => (
  <span className={`hd-inbox__badge hd-inbox__badge--${CATEGORY_LABEL[category] ? category : "other"}`}>
    {CATEGORY_LABEL[category] || "Mail"}
  </span>
);

// "9:41 AM" today, "Jun 12" this year, else "12/06/25".
function formatWhen(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay) return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  if (d.getFullYear() === now.getFullYear()) return d.toLocaleDateString([], { month: "short", day: "numeric" });
  return d.toLocaleDateString([], { year: "2-digit", month: "2-digit", day: "2-digit" });
}

function initialOf(name, email) {
  const src = (name || email || "?").trim();
  return src ? src[0] : "?";
}

// Mail HTML is third-party content: a fully sandboxed frame (no scripts, no same-origin) keeps it from touching this page or the session.
const MailBody = ({ mail }) => {
  if (mail.bodyHtml) {
    const srcDoc = `<!doctype html><html><head><meta charset="utf-8"><base target="_blank">
      <style>body{font-family: -apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#111;margin:0;padding:16px;line-height:1.5;} img{max-width:100%;height:auto;} a{color:#2563eb;}</style>
      </head><body>${mail.bodyHtml}</body></html>`;
    return <iframe title="message" sandbox="" srcDoc={srcDoc} className="hd-inbox__iframe" />;
  }
  return <pre className="hd-inbox__pre">{mail.bodyText || "(no content)"}</pre>;
};

const EmptyState = ({ icon, title, copy, action }) => (
  <div className="hd-inbox__state">
    <div className="hd-inbox__state-inner">
      <div className="hd-inbox__state-icon">{icon}</div>
      <p className="hd-inbox__state-title">{title}</p>
      {copy && <p className="hd-inbox__state-copy">{copy}</p>}
      {action}
    </div>
  </div>
);

/** The reader pane for one mail; the backend leaves it unread. */
function Reader({ id }) {
  const { data: selected, error, loading, reload } = useResource(`mail:${id}`, () => getInboxItem(id), { refreshMs: 0 });

  if (loading) return <EmptyState icon={<RefreshCw className="hd-inbox__spin" size={23} />} title="Opening message…" />;
  if (error)
    return (
      <EmptyState
        icon={<CircleAlert size={23} />}
        title="Message unavailable"
        copy={error}
        action={<button type="button" className="hd-inbox__retry" onClick={reload}>Try again</button>}
      />
    );
  if (!selected)
    return <EmptyState icon={<CircleAlert size={23} />} title="Message unavailable" copy="We couldn't open this message. Try selecting it again." />;

  return (
    <>
      <div className="hd-inbox__reader-head">
        <h2 className="hd-inbox__reader-subject">{selected.subject || "(no subject)"}</h2>
        <div className="hd-inbox__reader-meta">
          <span className="hd-inbox__sender">{initialOf(selected.fromName, selected.fromAddress)}</span>
          <div className="hd-inbox__sender-copy">
            <div className="hd-inbox__sender-line">
              <span className="hd-inbox__sender-name">{selected.fromName || selected.fromAddress || "Unknown sender"}</span>
              <Badge category={selected.category} />
            </div>
            {selected.fromName && <div className="hd-inbox__sender-address">{selected.fromAddress}</div>}
          </div>
          <span className="hd-inbox__reader-date">{new Date(selected.receivedAt).toLocaleString()}</span>
        </div>
      </div>
      <div className="hd-inbox__reader-body">
        <MailBody mail={selected} />
      </div>
    </>
  );
}

export function InboxView() {
  const inbox = useResource("inbox", () => getInbox());
  const [selectedId, setSelectedId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const items = inbox.data?.items || [];
  const unread = inbox.data?.unread || 0;

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await inbox.reload();
    } finally {
      setRefreshing(false);
    }
  }, [inbox]);

  let listBody;
  if (inbox.loading) {
    listBody = Array.from({ length: 5 }, (_, index) => (
      <div className="hd-inbox__skeleton" key={index} aria-hidden="true">
        <div className="hd-inbox__skeleton-line" />
        <div className="hd-inbox__skeleton-line" />
        <div className="hd-inbox__skeleton-line" />
      </div>
    ));
  } else if (inbox.error && items.length === 0) {
    listBody = (
      <EmptyState
        icon={<CircleAlert size={23} />}
        title="Inbox unavailable"
        copy={inbox.error}
        action={<button type="button" className="hd-inbox__retry" onClick={refresh}>Try again</button>}
      />
    );
  } else if (items.length === 0) {
    listBody = (
      <EmptyState
        icon={<InboxIcon size={23} />}
        title="Your inbox is ready"
        copy="OTPs, test emails, and recruiter replies will appear here as soon as they arrive."
      />
    );
  } else {
    listBody = items.map((m) => {
      const active = m.id === selectedId;
      const fromLabel = m.fromName || m.fromAddress || "Unknown sender";
      return (
        <button
          key={m.id}
          type="button"
          className={`hd-inbox__row${active ? " hd-inbox__row--active" : ""}${!m.isRead ? " hd-inbox__row--unread" : ""}`}
          onClick={() => setSelectedId(m.id)}
          aria-pressed={active}
        >
          <span className="hd-inbox__avatar">{initialOf(m.fromName, m.fromAddress)}</span>
          <span className="hd-inbox__row-main">
            <span className="hd-inbox__row-top">
              <span className="hd-inbox__from" style={{ fontWeight: m.isRead ? 550 : 750 }}>{fromLabel}</span>
              <span className="hd-inbox__time">{formatWhen(m.receivedAt)}</span>
            </span>
            <span className="hd-inbox__subject" style={{ fontWeight: m.isRead ? 450 : 700 }}>
              {m.subject || "(no subject)"}
            </span>
            <span className="hd-inbox__preview">
              <Badge category={m.category} />
              <span className="hd-inbox__snippet">{m.snippet || "No preview available"}</span>
            </span>
          </span>
          {!m.isRead && <span className="hd-inbox__dot" aria-label="Unread" />}
        </button>
      );
    });
  }

  return (
    <div className="hd-inbox">
      <header className="hd-inbox__header">
        <div>
          <h1 className="hd-inbox__title">Inbox</h1>
          <p className="hd-inbox__subtitle">
            Verification codes and replies from your applications. Reading a mail here leaves it unread in the app.
          </p>
        </div>
        <button type="button" className="hd-inbox__refresh" onClick={refresh} disabled={refreshing}>
          <RefreshCw size={15} className={refreshing ? "hd-inbox__spin" : undefined} />
          {refreshing ? "Refreshing…" : "Refresh"}
        </button>
      </header>

      <MailModeBar />

      <div className="hd-inbox__shell">
        <section className="hd-inbox__list" aria-label="Messages">
          <div className="hd-inbox__list-head">
            <span className="hd-inbox__list-title">Messages</span>
            <span className="hd-inbox__count">{unread > 0 ? `${unread} new` : items.length}</span>
          </div>
          {/* A failed refresh keeps the last list on screen, but says so rather than passing it off as current. */}
          {inbox.error && items.length > 0 && (
            <p className="hd-inbox__state-copy" role="alert" style={{ margin: 0, padding: "0.6rem 1rem", borderBottom: "1px solid var(--hd-gray-100)" }}>
              Couldn&rsquo;t refresh: {inbox.error}
            </p>
          )}
          <div className="hd-inbox__list-scroll">{listBody}</div>
        </section>

        <section className="hd-inbox__reader" aria-label="Message reader">
          {!selectedId ? (
            <EmptyState
              icon={<MailIcon size={23} />}
              title="Choose a message"
              copy="Select an email from the list to read its full contents here."
            />
          ) : (
            <Reader key={selectedId} id={selectedId} />
          )}
        </section>
      </div>
    </div>
  );
}
