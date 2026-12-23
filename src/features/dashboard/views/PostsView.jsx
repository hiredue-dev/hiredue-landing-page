"use client";

// The LinkedIn Posts tab, read-only: the desktop's ApplicationPage fed by the web's posts and dashboard reads.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Layers, MessageSquare, SearchIcon, Target, UserPlus } from "lucide-react";
import "../desktop/pages/ApplicationPage/ApplicationPage.css";
import { applicationsPageStyles as styles } from "../desktop/pages/ApplicationPage/styles.js";
import JobDetailsSidebar from "../desktop/pages/ApplicationPage/components/SidebarModal/SidebarModal.jsx";
import AgentStatus from "../desktop/components/AgentStatus.jsx";
import StatTile from "../desktop/components/StatTile.jsx";
import Input from "../desktop/components/ui/Input.jsx";
import Select from "../desktop/components/ui/Select.jsx";
import Button from "../desktop/components/ui/Button.jsx";
import { useResource } from "../hooks/useResource.js";
import { getDashboard, getPosts } from "../services/dashboardService.js";
import { DATE_FILTERS, JOB_TYPE_FILTERS, POST_STATUS_FILTERS, filterPosts } from "../rules.js";
import JobCard from "./posts/JobCard.jsx";
import { mapPost } from "./posts/helper.js";

const DATE_OPTIONS = DATE_FILTERS.map((d) => d.label);

// The desktop reveals ten at a time as the list scrolls.
const PAGE_SIZE = 10;

const messageStyle = { padding: "3rem", textAlign: "center", color: "var(--hd-slate-500)", fontSize: "1.2rem" };

export function PostsView() {
  const posts = useResource("posts", getPosts);
  const dashboard = useResource("dashboard", getDashboard);

  const [searchQuery, setSearchQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [jobType, setJobType] = useState("All");
  const [dateApplied, setDateApplied] = useState("All");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selection, setSelection] = useState(null);

  // Narrowing the list must return to the top of it, or a filter matching 3 posts would still render the 40 revealed before.
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [searchQuery, status, jobType, dateApplied]);

  const filtered = useMemo(
    () => filterPosts(posts.data?.posts || [], { query: searchQuery, status, jobType, date: dateApplied }).map(mapPost),
    [posts.data, searchQuery, status, jobType, dateApplied],
  );
  const total = filtered.length;
  const visible = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < total;
  const loadMore = useCallback(() => setVisibleCount((n) => Math.min(n + PAGE_SIZE, total)), [total]);

  // Totals like "posts analysed" can't come from the list (it only carries relevant posts); they come from the Dashboard's aggregate.
  const counts = dashboard.data?.posts?.counts;

  // Infinite scroll, rooted to the list's own scroll box since that is what scrolls.
  const sentinelRef = useRef(null);
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore || posts.loading) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) loadMore();
      },
      { root: node.closest("[data-posts-scroll]"), rootMargin: "200px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, posts.loading, loadMore]);

  // A failed first read is an error, not "no posts"; a failed refresh keeps the list it already has.
  const failed = posts.error && !posts.data;

  return (
    <div style={styles.pageContainer}>
      <div className="hd-ui" style={{ marginBottom: "1.25rem" }}>
        <AgentStatus />
      </div>

      <div style={{ display: "flex", gap: "1rem", marginBottom: "1.25rem", flexWrap: "wrap" }}>
        {counts ? (
          <>
            <StatTile icon={Layers} label="Total posts analysed" value={counts.posts_analyzed} tint="blue" />
            <StatTile icon={Target} label="Relevant posts found" value={counts.relevant_jobs} tint="amber" />
            <StatTile icon={UserPlus} label="Connections sent" value={counts.connections_sent} tint="purple" />
            <StatTile icon={MessageSquare} label="Messages sent" value={counts.messages_sent} tint="green" />
          </>
        ) : dashboard.error ? (
          <span style={{ fontSize: "0.85rem", color: "var(--hd-red-600)" }}>
            Couldn&apos;t load the post counts: {dashboard.error}
          </span>
        ) : (
          // StatTile shows 0 for a missing value, so placeholders stand in until the counts arrive.
          [0, 1, 2, 3].map((i) => (
            <div key={i} className="hd-skeleton" style={{ flex: 1, minWidth: 0, height: "5rem", borderRadius: "var(--radius-lg)" }} />
          ))
        )}
      </div>

      {/* Search, filters and the result count share one row, as on the Jobs page. */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1.25rem", flexWrap: "wrap" }}>
        <div style={{ ...styles.searchContainer, flex: 1, minWidth: "18rem", marginBottom: 0 }}>
          <div style={styles.searchIcon}>
            <SearchIcon size="1.125rem" strokeWidth={2.25} />
          </div>
          <Input
            className="app-search-input"
            type="text"
            placeholder="Search by job title, company, or location..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ paddingLeft: "3rem" }}
          />
        </div>

        <div style={{ minWidth: "9.5rem", flexShrink: 0 }}>
          <Select size="lg" value={status} items={POST_STATUS_FILTERS} placeholder="All statuses" onValueChange={setStatus} popupClassName="app-filter-select-popup" />
        </div>

        <div style={{ minWidth: "9rem", flexShrink: 0 }}>
          <Select size="lg" value={jobType} items={JOB_TYPE_FILTERS} placeholder="All types" onValueChange={setJobType} popupClassName="app-filter-select-popup" />
        </div>

        <div style={{ minWidth: "9.5rem", flexShrink: 0 }}>
          <Select size="lg" value={dateApplied} items={DATE_OPTIONS} placeholder="Any date" onValueChange={setDateApplied} popupClassName="app-filter-select-popup" />
        </div>

        <span style={{ fontSize: "0.85rem", color: "var(--hd-slate-500)", flexShrink: 0, whiteSpace: "nowrap" }}>
          {failed ? "—" : `${total} job post${total === 1 ? "" : "s"}`}
        </span>
      </div>

      <div style={styles.searchResultsWrapper}>
        <div className="glassy-scrollbar" data-posts-scroll style={styles.scrollArea}>
          {posts.loading ? (
            <div style={messageStyle}>Loading LinkedIn posts...</div>
          ) : failed ? (
            <div style={{ ...messageStyle, display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem" }}>
              <span>Couldn&apos;t load your LinkedIn posts: {posts.error}</span>
              <Button variant="outline" size="sm" onClick={posts.reload}>Try again</Button>
            </div>
          ) : visible.length > 0 ? (
            <>
              {visible.map((app) => (
                <JobCard
                  key={app.id}
                  app={app}
                  isSelected={selection?.id === app.id}
                  onViewDetails={() => setSelection({ kind: "post", id: app.id, title: app.role })}
                />
              ))}
              {/* In flow, so it only reaches the viewport once the rendered batch runs out. */}
              <div ref={sentinelRef} aria-hidden="true" style={{ height: "0.0625rem", flexShrink: 0 }} />
              {hasMore && (
                <div style={{ padding: "1rem", textAlign: "center", color: "var(--hd-slate-400)", fontSize: "0.9rem", flexShrink: 0 }}>
                  Loading more…
                </div>
              )}
            </>
          ) : (
            <div style={messageStyle}>No LinkedIn posts found matching your filters.</div>
          )}
        </div>
      </div>

      <JobDetailsSidebar selection={selection} onClose={() => setSelection(null)} />
    </div>
  );
}
