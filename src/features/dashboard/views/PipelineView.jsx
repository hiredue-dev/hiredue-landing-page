"use client";

// The Pipeline page (desktop "ATS", pages/AtsPage/NewAtsPage): every opportunity on the desktop's stage board, read-only.
import { useMemo, useRef, useState } from "react";
import { useResource } from "../hooks/useResource.js";
import { getJobs, getPosts } from "../services/dashboardService.js";
import { PIPELINE_COLUMNS, pipelineColumns } from "../rules.js";
import AgentStatus from "../desktop/components/AgentStatus.jsx";
import Button from "../desktop/components/ui/Button.jsx";
import JobDetailsSidebar from "../desktop/pages/ApplicationPage/components/SidebarModal/SidebarModal.jsx";
import { atsPageStyles as styles } from "../desktop/pages/AtsPage/stylesNew.js";
import { Column } from "./pipeline/Board.jsx";

export function PipelineView() {
  const posts = useResource("posts", getPosts);
  const jobs = useResource("jobs", getJobs);
  const [selection, setSelection] = useState(null);
  const [scrollbarActive, setScrollbarActive] = useState(false);
  const scrollTimeoutRef = useRef(null);
  const columns = useMemo(() => (posts.data && jobs.data ? pipelineColumns(posts.data.posts, jobs.data) : null), [posts.data, jobs.data]);
  const error = posts.error || jobs.error;

  const handleScrollActivity = () => {
    setScrollbarActive(true);
    clearTimeout(scrollTimeoutRef.current);
    scrollTimeoutRef.current = setTimeout(() => setScrollbarActive(false), 250);
  };

  return (
    <div style={styles.pageContainer}>
      <div className="hd-ui" style={{ marginBottom: "1.25rem" }}>
        <AgentStatus />
      </div>

      {error && (
        <div role="alert" className="mb-4 flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span className="min-w-0 flex-1">Couldn&apos;t load the pipeline: {error}</span>
          <Button variant="outline" size="sm" onClick={() => { posts.reload(); jobs.reload(); }}>Try again</Button>
        </div>
      )}

      <div
        style={styles.boardWrapper}
        className={`glassy-scrollbar ${scrollbarActive ? "glassy-scrollbar-active" : ""}`}
        onScroll={handleScrollActivity}
      >
        <div
          style={styles.boardContainer}
          className={`glassy-scrollbar ${scrollbarActive ? "glassy-scrollbar-active" : ""}`}
          onScroll={handleScrollActivity}
        >
          {PIPELINE_COLUMNS.map((col) => (
            <Column
              key={col.key}
              id={col.key}
              title={col.title}
              // A failed load leaves the board in loading rather than claiming empty columns.
              cards={columns ? columns[col.key] : null}
              onCardClick={(card) => setSelection({ kind: card.kind, id: card.id, title: card.title })}
            />
          ))}
        </div>
      </div>

      <JobDetailsSidebar selection={selection} onClose={() => setSelection(null)} />
    </div>
  );
}
