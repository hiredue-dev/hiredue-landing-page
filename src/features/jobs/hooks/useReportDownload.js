"use client";

import { useCallback } from "react";
import { useAuth } from "@/features/auth/context/AuthContext.jsx";
import { reportAppDownloaded } from "@/features/subscription/services/subscriptionService.js";
import { isPhone } from "../downloads.js";

/** Tells the backend that a signed-in person's installer download started, which starts free access waiting for it. The download never waits for this. */
export function useReportDownload() {
  const { refreshSubscription } = useAuth();
  return useCallback(() => {
    // A phone can fetch the file but not run it, so the days would start for nothing.
    if (isPhone()) return;
    reportAppDownloaded()
      .then((response) => response.success && refreshSubscription())
      .catch(() => {});
  }, [refreshSubscription]);
}
