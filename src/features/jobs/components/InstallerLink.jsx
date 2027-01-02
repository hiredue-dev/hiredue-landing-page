"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/features/auth/context/AuthContext.jsx";
import { useAuthModal } from "@/features/auth/components/FloatingAuthModal.jsx";
import { startedPath } from "../downloads.js";
import { useReportDownload } from "../hooks/useReportDownload.js";

/**
 * The one link to an installer file. Signed in, it downloads the build and reports it. Signed out, it asks for an account first, and the download starts on /download/started once there is one.
 *
 * `onDownload` runs when a download starts, `onAskAccount` when the account is asked for instead.
 */
export function InstallerLink({ build, jobId, onDownload, onAskAccount, className, children }) {
  const pathname = usePathname();
  const { isAuthenticated, isLoading } = useAuth();
  const { showModal } = useAuthModal();
  const reportDownload = useReportDownload();

  if (isAuthenticated) {
    return (
      <a
        href={build.url}
        download
        rel="noopener noreferrer"
        className={className}
        onClick={() => {
          reportDownload();
          onDownload?.();
        }}
      >
        {children}
      </a>
    );
  }

  const path = startedPath({ build: build.key, jobId });
  return (
    <Link
      href={path}
      className={className}
      onClick={(event) => {
        // Not known yet whether they are signed in: the started page waits for that, then downloads or asks.
        if (isLoading) return;
        // On the started page the address has to change too, or signing in would start the build it was opened for.
        if (pathname !== "/download/started") event.preventDefault();
        onAskAccount?.();
        showModal({ view: "signup", redirectTo: path });
      }}
    >
      {children}
    </Link>
  );
}
