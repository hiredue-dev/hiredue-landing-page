import { Suspense } from "react";
import { DownloadStarted } from "@/features/jobs/components/DownloadStarted";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata({
  // Not "has started": a signed-out visitor is asked for an account first.
  title: "Your HireDue download",
  description: "Get the HireDue desktop app. Open it, sign in, and it applies to jobs for you.",
  path: "/download/started",
  noIndex: true,
});

export default function DownloadStartedPage() {
  // useSearchParams (for ?job= and ?build=) needs a Suspense boundary.
  return (
    <Suspense fallback={null}>
      <DownloadStarted />
    </Suspense>
  );
}
