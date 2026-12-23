"use client";

// The desktop's Dashboard tab (HomePage), read-only: agent status, the Activity chart and the four stat cards, fed by the web's synced data.
import { useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { Activity, FileCheck, ListFilter, Send, Target } from "lucide-react";
import { Card } from "../shadcn/card.jsx";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from "../shadcn/chart.jsx";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "../shadcn/dropdown-menu.jsx";
import { Button } from "../shadcn/button.jsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../shadcn/select.jsx";
import { Skeleton } from "../shadcn/skeleton.jsx";
import AgentStatus from "../desktop/components/AgentStatus.jsx";
import AnimatedNumber from "../desktop/components/AnimatedNumber.jsx";
import JobDetailsSidebar from "../desktop/pages/ApplicationPage/components/SidebarModal/SidebarModal.jsx";
import { useResource } from "../hooks/useResource.js";
import { getDashboard, getJobs } from "../services/dashboardService.js";
import { PERIODS, buildCards, buildGraph } from "../metrics.js";

// Fixed slot order — colour follows the entity, never its rank, so a series keeps its colour no matter what else is on screen.
const CHART_CONFIG = {
  relevantJobs: { label: "Relevant jobs found", color: "var(--chart-1)" },
  easyApplied: { label: "Easy Apply · applied", color: "var(--chart-2)" },
  naukriApplied: { label: "Naukri · applied", color: "var(--chart-3)" },
  founditApplied: { label: "Foundit · applied", color: "var(--chart-4)" },
  instahyreApplied: { label: "Instahyre · applied", color: "var(--chart-6)" },
  careerPagesApplied: { label: "Career Pages · applied", color: "var(--chart-5)" },
};

const SERIES_KEYS = Object.keys(CHART_CONFIG);

const ICON_TINTS = {
  blue: "bg-[var(--hd-blue-50)] text-[color:var(--hd-blue-500)]",
  purple: "bg-[var(--hd-purple-100)] text-[color:var(--hd-purple-600)]",
  green: "bg-[var(--hd-emerald-50)] text-[color:var(--hd-emerald-500)]",
  orange: "bg-[var(--hd-orange-50)] text-[color:var(--hd-orange-600)]",
};

const PILL_TINTS = {
  SUCCESS: "bg-[var(--hd-emerald-50)] text-[color:var(--hd-emerald-600)]",
  READY: "bg-[var(--hd-green-100)] text-[color:var(--hd-green-800)]",
  MATCHED: "bg-[var(--hd-blue-50)] text-[color:var(--hd-blue-600)]",
  SENT: "bg-[var(--hd-lime-100)] text-[color:var(--hd-lime-700)]",
  APPLIED: "bg-[var(--hd-emerald-50)] text-[color:var(--hd-emerald-600)]",
  SCANNED: "bg-[var(--hd-gray-100)] text-[color:var(--hd-gray-600)]",
};

const CARDS = [
  { key: "scanned", title: "Total jobs scanned", icon: Activity, tint: "blue", pill: "SCANNED" },
  { key: "relevant", title: "Relevant jobs found", icon: Target, tint: "orange", pill: "MATCHED" },
  { key: "outreach", title: "Outreach", icon: Send, tint: "purple", pill: "SENT" },
  { key: "applications", title: "Job applications", icon: FileCheck, tint: "green", pill: "APPLIED" },
];

const StatusPill = ({ label }) => (
  <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-2xs font-bold uppercase tracking-wide ${PILL_TINTS[label] || PILL_TINTS.SCANNED}`}>
    {label}
  </span>
);

// Label + value top-left, tinted icon top-right, then Recent Actions; the filter switches both the headline number and the list between sources.
const StatCard = ({ metric, title, icon, tint, pill, onItemClick }) => {
  const Icon = icon;
  const [filter, setFilter] = useState("all");

  const active = metric.breakdown.find((b) => b.key === filter);
  const value = filter === "all" ? metric.total : active?.value ?? 0;
  const items = (filter === "all" ? metric.recent : metric.recent.filter((item) => item.source === filter)).slice(0, 3);

  return (
    <Card className="hd-ui gap-0 p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</p>
          <p className="mt-1.5 text-3xl font-bold leading-none tabular-nums text-foreground">
            <AnimatedNumber value={value} />
          </p>
        </div>
        <div className={`flex size-11 shrink-0 items-center justify-center rounded-lg ${ICON_TINTS[tint]}`}>
          <Icon className="size-5" strokeWidth={2.5} />
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between gap-2">
        <p className="text-2xs font-semibold uppercase tracking-wider text-muted-foreground">Recent actions</p>
        {metric.breakdown.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="-mr-2 h-7 text-muted-foreground">
                <ListFilter className="size-3.5" />
                {filter === "all" ? "All" : active?.label}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="hd-ui min-w-52">
              <DropdownMenuRadioGroup value={filter} onValueChange={setFilter}>
                <DropdownMenuRadioItem value="all">
                  <span className="flex-1">All sources</span>
                  <span className="tabular-nums text-muted-foreground">{metric.total.toLocaleString()}</span>
                </DropdownMenuRadioItem>
                {metric.breakdown.map((b) => (
                  <DropdownMenuRadioItem key={b.key} value={b.key}>
                    <span className="flex-1">{b.label}</span>
                    <span className="tabular-nums text-muted-foreground">{b.value.toLocaleString()}</span>
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      <div className="mt-3 flex flex-col gap-3">
        {items.length === 0 && <p className="py-1 text-sm text-muted-foreground">No recent actions</p>}
        {items.map((item, idx) => (
          <button
            key={`${item.kind}-${item.id || `${item.title}-${idx}`}-${item.source}`}
            type="button"
            onClick={() => onItemClick?.(item)}
            className="group flex w-full items-center justify-between gap-2 text-left"
          >
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-medium text-foreground group-hover:underline">{item.title}</span>
              <span className="text-xs text-muted-foreground">{item.time}</span>
            </span>
            <StatusPill label={pill} />
          </button>
        ))}
      </div>
    </Card>
  );
};

// A failed load must not read as a quiet dashboard full of zeros.
const LoadError = ({ message, onRetry }) => (
  <Card className="hd-ui flex-row items-center justify-between gap-4 p-6">
    <div className="min-w-0">
      <p className="text-sm font-semibold text-foreground">Couldn&apos;t load your dashboard</p>
      <p className="mt-0.5 text-sm text-muted-foreground">{message}</p>
    </div>
    <Button variant="outline" size="sm" onClick={onRetry}>
      Try again
    </Button>
  </Card>
);

export function DashboardView() {
  const dashboard = useResource("dashboard", getDashboard);
  const jobs = useResource("jobs", getJobs);
  const [period, setPeriod] = useState("daily");
  const [selectedJob, setSelectedJob] = useState(null);

  const ready = Boolean(dashboard.data && jobs.data);
  const error = dashboard.error || jobs.error;
  const cards = useMemo(() => (ready ? buildCards(dashboard.data, jobs.data) : null), [ready, dashboard.data, jobs.data]);
  const graph = useMemo(() => buildGraph(dashboard.data, jobs.data, period), [dashboard.data, jobs.data, period]);
  const retry = () => {
    dashboard.reload();
    jobs.reload();
  };

  const openItem = (item) => setSelectedJob({ kind: item.kind, id: item.id, title: item.title });

  return (
    <div className="hd-ui flex flex-col gap-5 p-6">
      <AgentStatus />

      {error && !ready && <LoadError message={error} onRetry={retry} />}

      <Card className="gap-0 p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-foreground">Activity</h3>
            <p className="mt-0.5 text-sm text-muted-foreground">Jobs matched and applications submitted across every connected platform.</p>
          </div>
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger size="sm" className="w-44" aria-label="Period">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="hd-ui">
              {PERIODS.map((p) => (
                <SelectItem key={p.value} value={p.value}>
                  {p.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="mt-5">
          {!ready ? (
            <Skeleton className={`h-[220px] w-full ${error ? "animate-none" : ""}`} />
          ) : (
            <ChartContainer config={CHART_CONFIG} className="aspect-auto h-[220px] w-full">
              <LineChart data={graph} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={28} />
                <YAxis tickLine={false} axisLine={false} width={32} allowDecimals={false} />
                <ChartTooltip content={<ChartTooltipContent indicator="line" />} />
                <ChartLegend content={<ChartLegendContent />} />
                {SERIES_KEYS.map((key) => (
                  <Line key={key} dataKey={key} type="monotone" stroke={`var(--color-${key})`} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
                ))}
              </LineChart>
            </ChartContainer>
          )}
        </div>
      </Card>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {cards
          ? CARDS.map((c) => (
              <StatCard key={c.key} title={c.title} metric={cards[c.key]} icon={c.icon} tint={c.tint} pill={c.pill} onItemClick={openItem} />
            ))
          : CARDS.map((c) => <Skeleton key={c.key} className={`h-64 ${error ? "animate-none" : ""}`} />)}
      </div>

      <JobDetailsSidebar selection={selectedJob} onClose={() => setSelectedJob(null)} />
    </div>
  );
}
