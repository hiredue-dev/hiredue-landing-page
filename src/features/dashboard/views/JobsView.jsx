"use client";

// The Jobs page (desktop pages/JobsPage): every job the agent acted on, one platform at a time behind the dock, read-only.
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Briefcase, Building2, CircleCheck, Globe, Layers, Linkedin, RefreshCw, SearchIcon, SettingsIcon, Target, Zap } from "lucide-react";
import { useResource } from "../hooks/useResource.js";
import { getJobs, getProfile } from "../services/dashboardService.js";
import { JOB_PLATFORMS, JOB_STATUS_FILTERS, filterJobs, jobStats, jobsForPlatform } from "../rules.js";
import { useDashboardLinks } from "../components/DashboardShell.jsx";
import { applicationsPageStyles as styles } from "../desktop/pages/ApplicationPage/styles.js";
import "../desktop/pages/ApplicationPage/ApplicationPage.css";
import JobDetailsSidebar from "../desktop/pages/ApplicationPage/components/SidebarModal/SidebarModal.jsx";
import AgentStatus from "../desktop/components/AgentStatus.jsx";
import StatTile from "../desktop/components/StatTile.jsx";
import PageDock from "../desktop/components/PageDock.jsx";
import Input from "../desktop/components/ui/Input.jsx";
import Select from "../desktop/components/ui/Select.jsx";
import Button from "../desktop/components/ui/Button.jsx";
import "../desktop/components/ui/Button.css";
import JobCard from "./jobs/JobCard.jsx";
import { Monster } from "./jobs/icons.jsx";
import { byNewest, mapJob } from "./jobs/helper.js";

const PAGE_SIZE = 10;

// Grid children that aren't cards (empty states, sentinel) must span the row.
const FULL_ROW = { gridColumn: "1 / -1" };

const MESSAGE = { ...FULL_ROW, padding: "3rem", textAlign: "center", color: "var(--hd-slate-500)", fontSize: "1.2rem" };

const PLATFORM_ICONS = {
  linkedin: Linkedin,
  naukri: Briefcase,
  foundit: Globe,
  instahyre: Zap,
  monster: Monster,
  careerPages: Building2,
};

// Desktop JobsPage/helper.js JOB_PLATFORMS marks Career Pages as beta.
const BETA = new Set(["careerPages"]);

// A tile whose number is not known yet: an unknown count is not zero.
const PendingTile = () => <div className="hd-skeleton" aria-hidden="true" style={{ flex: 1, minWidth: 0, height: "5rem", borderRadius: "var(--radius-lg)" }} />;

// Shown instead of the list when the active portal was never connected; connecting happens in the desktop app.
const ConnectPrompt = ({ platform }) => {
  const Icon = PLATFORM_ICONS[platform.key];
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "0.75rem", padding: "4rem 2rem", textAlign: "center" }}>
      <div
        style={{
          width: "3.5rem",
          height: "3.5rem",
          borderRadius: "var(--radius-lg)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "var(--hd-slate-100)",
          color: "var(--hd-slate-600)",
        }}
      >
        <Icon size={26} />
      </div>
      <div style={{ fontSize: "1.15rem", fontWeight: 700, color: "var(--hd-slate-900)" }}>{`${platform.short} isn't connected`}</div>
      <p style={{ margin: 0, maxWidth: "26rem", fontSize: "0.95rem", color: "var(--hd-slate-500)", lineHeight: 1.5 }}>
        {`Connect ${platform.short} in the HireDue desktop app to start applying to jobs there automatically.`}
      </p>
    </div>
  );
};

export function JobsView() {
  const jobs = useResource("jobs", getJobs);
  const profile = useResource("profile", getProfile);
  const { href } = useDashboardLinks();
  const [platform, setPlatform] = useState("linkedin");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("Applied");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selection, setSelection] = useState(null);

  // Narrowing the list must send the user back to the top of it.
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [searchQuery, statusFilter, platform]);

  const rows = useMemo(() => jobsForPlatform(jobs.data, platform), [jobs.data, platform]);
  const filtered = useMemo(() => filterJobs(rows, { query: searchQuery, status: statusFilter }).sort(byNewest).map(mapJob), [rows, searchQuery, statusFilter]);
  const visible = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;
  const stats = jobStats(rows);
  const total = filtered.length;

  const activePlatform = JOB_PLATFORMS.find((p) => p.key === platform);
  const credential = activePlatform.credential ? (profile.data?.credentials || []).find((c) => c.platformName === activePlatform.credential) : null;
  // Career pages need no account; for the rest, no jobs and no connection means the portal was never set up, which is different from "nothing found".
  const needsConnect = Boolean(profile.data && activePlatform.credential && !credential && rows.length === 0);
  const loading = jobs.loading;

  // Infinite scroll: reveal the next slice when the sentinel at the end of the list scrolls into view.
  const sentinelRef = useRef(null);
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore || loading) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setVisibleCount((prev) => prev + PAGE_SIZE);
      },
      // The sentinel lives inside the list's own scroll box, not the viewport.
      { root: node.closest("[data-jobs-scroll]"), rootMargin: "200px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loading, visibleCount]);

  const refresh = () => {
    jobs.reload();
    profile.reload();
  };

  return (
    <div style={{ ...styles.pageContainer, position: "relative" }}>
      <div className="hd-ui" style={{ marginBottom: "1.25rem" }}>
        <AgentStatus />
      </div>

      <div style={{ display: "flex", gap: "1rem", marginBottom: "1.25rem", flexWrap: "wrap" }}>
        {jobs.data ? (
          <>
            <StatTile icon={Layers} label="Jobs scanned" value={stats.total} tint="blue" />
            <StatTile icon={Target} label="Relevant jobs identified" value={stats.relevant} tint="amber" />
            <StatTile icon={CircleCheck} label="Jobs applied" value={stats.applied} tint="green" />
          </>
        ) : (
          <>
            <PendingTile />
            <PendingTile />
            <PendingTile />
          </>
        )}
      </div>

      {/* Search, status, connectors and refresh share one row. */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1.25rem", flexWrap: "wrap" }}>
        <div style={{ ...styles.searchContainer, flex: 1, minWidth: "18rem", marginBottom: 0 }}>
          <div style={styles.searchIcon}>
            <SearchIcon size="1.125rem" strokeWidth={2.25} />
          </div>
          <Input
            className="app-search-input"
            type="text"
            placeholder={`Search ${activePlatform?.short || ""} jobs by title, company, or location…`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ paddingLeft: "3rem" }}
          />
        </div>
        <div style={{ minWidth: "10rem", flexShrink: 0 }}>
          <Select
            size="lg"
            value={statusFilter}
            items={JOB_STATUS_FILTERS}
            placeholder="All statuses"
            onValueChange={setStatusFilter}
            popupClassName="app-filter-select-popup"
          />
        </div>
        {!needsConnect && jobs.data && (
          <span style={{ fontSize: "0.85rem", color: "var(--hd-slate-500)", flexShrink: 0, whiteSpace: "nowrap" }}>
            {total} result{total === 1 ? "" : "s"}
          </span>
        )}
        <Link href={href("/settings")} className="ui-button ui-button--outline ui-button--size-md" style={{ flexShrink: 0 }}>
          <SettingsIcon size={16} style={{ marginRight: "0.39063rem" }} /> Manage connectors
        </Link>
        <Button variant="outline" size="md" onClick={refresh} disabled={loading} style={{ flexShrink: 0 }}>
          <RefreshCw size={16} style={{ marginRight: "0.39063rem" }} /> Refresh
        </Button>
      </div>

      <div style={styles.searchResultsWrapper}>
        {/* Grid columns/gap come from .jobs-card-grid; spreading styles.scrollArea would reinstate its display:flex and beat the class. */}
        <div
          className="glassy-scrollbar jobs-card-grid"
          data-jobs-scroll
          style={{
            flex: 1,
            overflowY: "auto",
            overflowX: "hidden",
            padding: "0.29297rem 0.58594rem 0.29297rem 0.29297rem",
            // Extra bottom padding so the last row clears the floating dock.
            paddingBottom: "7.5rem",
          }}
        >
          {needsConnect ? (
            <div style={FULL_ROW}>
              <ConnectPrompt platform={activePlatform} />
            </div>
          ) : loading ? (
            <div style={MESSAGE}>Loading jobs…</div>
          ) : jobs.error && !jobs.data ? (
            <div style={{ ...MESSAGE, display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem" }}>
              <span>Couldn&apos;t load your jobs. {jobs.error}</span>
              <Button variant="outline" size="md" onClick={jobs.reload}>
                Try again
              </Button>
            </div>
          ) : visible.length > 0 ? (
            <>
              {visible.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  isSelected={selection?.id === job.id}
                  onClick={() => setSelection({ kind: job.kind, id: job.id, title: job.role })}
                />
              ))}
              {/* Watched by the IntersectionObserver above; kept in flow so it only reaches the viewport once the rendered batch runs out. */}
              <div ref={sentinelRef} aria-hidden="true" style={{ ...FULL_ROW, height: "0.0625rem" }} />
              {hasMore && <div style={{ ...FULL_ROW, padding: "1rem", textAlign: "center", color: "var(--hd-slate-400)", fontSize: "0.9rem" }}>Loading more…</div>}
            </>
          ) : stats.total > 0 ? (
            <div style={MESSAGE}>
              No relevant jobs to show for {activePlatform?.short}. {stats.total.toLocaleString()} job(s) were scanned but none matched your relevance threshold
              {searchQuery || statusFilter !== "All" ? " and current filters" : ""}.
            </div>
          ) : (
            <div style={MESSAGE}>
              No {activePlatform?.short} jobs yet.{" "}
              {platform === "linkedin"
                ? "Easy Apply will fill this in once it runs."
                : platform === "careerPages"
                  ? "The career pages automation runs about every 6 hours and lists the jobs it applies to here."
                  : "They appear here once the portal's pipeline runs in the desktop app."}
            </div>
          )}
        </div>
      </div>

      <PageDock
        items={JOB_PLATFORMS.map((p) => ({
          key: p.key,
          // `short` under the icon, full `label` in the tooltip.
          label: p.label,
          caption: p.short,
          icon: PLATFORM_ICONS[p.key],
          badge: jobs.data ? `${jobStats(jobsForPlatform(jobs.data, p.key)).applied.toLocaleString()} applied` : undefined,
          tag: BETA.has(p.key) ? "Beta" : undefined,
        }))}
        value={platform}
        onChange={setPlatform}
      />

      <JobDetailsSidebar selection={selection} onClose={() => setSelection(null)} />
    </div>
  );
}
