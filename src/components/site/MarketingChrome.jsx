"use client";

import { usePathname } from "next/navigation";

// The marketing navbar, footer and chat button frame every page but the signed-in dashboard, which has its own app frame.
// On app.hiredue.com the path has no /dashboard in it, so the dashboard's stylesheet hides [data-marketing-chrome] there too.
export function MarketingChrome({ children }) {
  const pathname = usePathname();
  if (pathname?.startsWith("/dashboard")) return null;
  return <div data-marketing-chrome className="contents">{children}</div>;
}
