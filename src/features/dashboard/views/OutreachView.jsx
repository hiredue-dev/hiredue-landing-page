"use client";

// The Outreach page (desktop pages/OutreachPage): one card per job the agent reached out about, with who it is talking to, read-only.
import { useEffect, useMemo, useRef, useState } from "react";
import { Layers, MessageSquare, SearchIcon, Target, UserPlus } from "lucide-react";
import { useResource } from "../hooks/useResource.js";
import { getDashboard, getOutreach } from "../services/dashboardService.js";
import { DATE_FILTERS, OUTREACH_SOURCE_FILTERS, OUTREACH_STATUS_FILTERS, filterOutreach, groupOutreachByJob, outreachStats } from "../rules.js";
import "../desktop/pages/ApplicationPage/ApplicationPage.css";
import { applicationsPageStyles as styles } from "../desktop/pages/ApplicationPage/styles.js";
import AgentStatus from "../desktop/components/AgentStatus.jsx";
import StatTile from "../desktop/components/StatTile.jsx";
import Input from "../desktop/components/ui/Input.jsx";
import Select from "../desktop/components/ui/Select.jsx";
import Button from "../desktop/components/ui/Button.jsx";
import OutreachCard from "./outreach/OutreachCard.jsx";
import OutreachDetails from "./outreach/OutreachDetails.jsx";
import { mapOutreach } from "./outreach/helper.js";

const PAGE_SIZE = 10;

const DATE_OPTIONS = DATE_FILTERS.map((d) => d.label);

const MESSAGE = { padding: "3rem", textAlign: "center", color: "var(--hd-slate-500)", fontSize: "1.2rem" };

const newestFirst = (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0);

// A tile whose number is not known yet: an unknown count is not zero.
const PendingTile = () => <div className="hd-skeleton" aria-hidden="true" style={{ flex: 1, minWidth: 0, height: "5rem", borderRadius: "var(--radius-lg)" }} />;

const Tile = ({ value, ...props }) => (value === null || value === undefined ? <PendingTile /> : <StatTile value={value} {...props} />);

export function OutreachView() {
  const outreach = useResource("outreach", getOutreach);
  const dashboard = useResource("dashboard", getDashboard);
  const [searchQuery, setSearchQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [source, setSource] = useState("All");
  const [dateAdded, setDateAdded] = useState("All");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selected, setSelected] = useState(null);

  // Narrowing the list must return to the top of it.
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [searchQuery, status, source, dateAdded]);

  const rows = useMemo(() => outreach.data?.outreach || [], [outreach.data]);
  const cards = useMemo(() => groupOutreachByJob(rows), [rows]);
  const filtered = useMemo(
    () => filterOutreach(cards, { query: searchQuery, status, source, date: dateAdded }).sort(newestFirst).map(mapOutreach),
    [cards, searchQuery, status, source, dateAdded]
  );
  const visible = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;
  const total = filtered.length;
  const counts = outreach.data ? outreachStats(rows) : null;
  const reachOut = dashboard.data?.jobReachOut;
  const loading = outreach.loading;

  // Infinite scroll, rooted to the list's own scroll box, which is what actually scrolls.
  const sentinelRef = useRef(null);
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore || loading) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setVisibleCount((prev) => prev + PAGE_SIZE);
      },
      { root: node.closest("[data-posts-scroll]"), rootMargin: "200px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loading, visibleCount]);

  return (
    <div style={styles.pageContainer}>
      <div className="hd-ui" style={{ marginBottom: "1.25rem" }}>
        <AgentStatus />
      </div>

      <div style={{ display: "flex", gap: "1rem", marginBottom: "1.25rem", flexWrap: "wrap" }}>
        <Tile icon={Layers} label="Jobs analysed" value={reachOut?.jobsAnalysed} tint="blue" />
        <Tile icon={Target} label="Relevant jobs found" value={reachOut?.relevantJobs} tint="amber" />
        <Tile icon={UserPlus} label="Connections sent" value={counts?.connectionsSent} tint="purple" />
        <Tile icon={MessageSquare} label="Messages sent" value={counts?.messagesSent} tint="green" />
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1.25rem", flexWrap: "wrap" }}>
        <div style={{ ...styles.searchContainer, flex: 1, minWidth: "18rem", marginBottom: 0 }}>
          <div style={styles.searchIcon}>
            <SearchIcon size="1.125rem" strokeWidth={2.25} />
          </div>
          <Input
            className="app-search-input"
            type="text"
            placeholder="Search by job title, company, location, or person..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ paddingLeft: "3rem" }}
          />
        </div>

        <div style={{ minWidth: "10.5rem", flexShrink: 0 }}>
          <Select size="lg" value={status} items={OUTREACH_STATUS_FILTERS} placeholder="All statuses" onValueChange={setStatus} popupClassName="app-filter-select-popup" />
        </div>

        <div style={{ minWidth: "10rem", flexShrink: 0 }}>
          <Select size="lg" value={source} items={OUTREACH_SOURCE_FILTERS} placeholder="All sources" onValueChange={setSource} popupClassName="app-filter-select-popup" />
        </div>

        <div style={{ minWidth: "9.5rem", flexShrink: 0 }}>
          <Select size="lg" value={dateAdded} items={DATE_OPTIONS} placeholder="Any date" onValueChange={setDateAdded} popupClassName="app-filter-select-popup" />
        </div>

        {outreach.data && (
          <span style={{ fontSize: "0.85rem", color: "var(--hd-slate-500)", flexShrink: 0, whiteSpace: "nowrap" }}>
            {total} outreach{total === 1 ? "" : "es"}
          </span>
        )}
      </div>

      <div style={styles.searchResultsWrapper}>
        <div className="glassy-scrollbar" data-posts-scroll style={styles.scrollArea}>
          {loading ? (
            <div style={MESSAGE}>Loading outreach...</div>
          ) : outreach.error && !outreach.data ? (
            <div style={{ ...MESSAGE, display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem" }}>
              <span>Couldn&apos;t load your outreach. {outreach.error}</span>
              <Button variant="outline" size="md" onClick={outreach.reload}>
                Try again
              </Button>
            </div>
          ) : visible.length > 0 ? (
            <>
              {visible.map((row) => (
                <OutreachCard key={row.id} row={row} isSelected={selected?.id === row.id} onViewDetails={() => setSelected(row)} />
              ))}
              <div ref={sentinelRef} aria-hidden="true" style={{ height: "0.0625rem", flexShrink: 0 }} />
              {hasMore && <div style={{ padding: "1rem", textAlign: "center", color: "var(--hd-slate-400)", fontSize: "0.9rem", flexShrink: 0 }}>Loading more…</div>}
            </>
          ) : cards.length > 0 ? (
            <div style={MESSAGE}>No outreach matches these filters.</div>
          ) : (
            <div style={MESSAGE}>No outreach yet. People the Job Reach Out automation contacts appear here.</div>
          )}
        </div>
      </div>

      <OutreachDetails row={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
