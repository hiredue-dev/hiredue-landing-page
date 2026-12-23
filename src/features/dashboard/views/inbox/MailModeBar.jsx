"use client";

// The desktop Inbox's mail mode bar, read-only: which mode the account is in and the HireDue address applications go out under.
import { useCallback, useState } from "react";
import { CircleCheck, CopyIcon, Mail } from "lucide-react";
import { useResource } from "../../hooks/useResource.js";
import { getMailSettings } from "../../services/dashboardService.js";
import { mailModeStyles as m } from "./styles.js";

const MailModeBar = () => {
  const { data: settings, loading } = useResource("mail-settings", getMailSettings, { refreshMs: 0 });
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    if (!settings?.address) return;
    try {
      await navigator.clipboard.writeText(settings.address);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable — the address is selectable on screen anyway */
    }
  }, [settings]);

  // As on the desktop, the bar just doesn't render until (or unless) the settings load.
  if (loading || !settings) return null;

  // The desktop moves a forwarding account onto managed mail when it next reads its settings; until then the web says what is stored.
  const forwarding = settings.mailMode === "forwarding";

  return (
    <div style={m.wrap}>
      <div style={m.left}>
        <span style={m.icon}>
          <Mail size={16} />
        </span>
        <div style={m.copyWrap}>
          <div style={m.modeLine}>
            <span style={m.modeName}>HireDue address</span>
            <span style={{ ...m.pill, ...(forwarding ? m.pillForwarding : m.pillManaged) }}>
              {forwarding ? "Forwarding" : "Managed"}
            </span>
          </div>
          <p style={m.detail}>
            Applications go out as{" "}
            <button type="button" style={m.address} onClick={handleCopy} title="Copy address">
              {settings.address || "—"}
              {copied ? <CircleCheck size={13} /> : <CopyIcon size={13} />}
            </button>{" "}
            and verification codes are read from this inbox.
          </p>
        </div>
      </div>
    </div>
  );
};

export default MailModeBar;
