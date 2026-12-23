import { Inter } from "next/font/google";
import { createPageMetadata } from "@/lib/seo";
import { DashboardShell } from "@/features/dashboard/components/DashboardShell.jsx";
import "@/features/dashboard/theme.css";

// The desktop app's face: Inter with its optical-size axis, as its index.html loads it from Google Fonts.
const inter = Inter({ subsets: ["latin"], axes: ["opsz"], display: "swap" });

// Runs before first paint so a dark-theme user never sees a light flash; same storage key and rule as the desktop's ThemeContext.
const THEME_SCRIPT = `(function(){try{var p=localStorage.getItem("hd-theme");var d=p==="dark"||(p!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.setAttribute("data-theme",d?"dark":"light")}catch(e){}})();`;

// A signed-in, per-user view: nothing here is for search engines.
export const metadata = createPageMetadata({
  title: "Dashboard",
  description: "A read-only view of what your HireDue desktop agent is doing.",
  path: "/dashboard",
  noIndex: true,
});

export default function DashboardLayout({ children }) {
  return (
    <div className={`hd-app ${inter.className}`}>
      <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      <style>{`:root{--hd-font-inter:${inter.style.fontFamily}}`}</style>
      <DashboardShell>
        {children}
      </DashboardShell>
    </div>
  );
}
