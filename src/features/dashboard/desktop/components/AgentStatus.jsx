"use client";

// The desktop's agent status card (components/AgentStatus), read-only: what the agent is doing, when it runs next, and the time it has saved, from its last heartbeat.
import { useEffect, useMemo, useState } from 'react';
import { ThinkingOrb } from 'thinking-orbs';
import { Badge } from '../../shadcn/badge.jsx';
import { useAuth } from '@/features/auth/context/AuthContext';
import { useAgent } from '../../components/DashboardShell.jsx';
import { agentPresence, flowState, formatCountdown } from '../../rules.js';
import { relativeTime } from '../../metrics.js';
import { useDashboardTheme } from '../hooks/useDashboardTheme.js';
import AnimatedNumber from './AnimatedNumber.jsx';

// The automations the desktop card watches, with its labels and fallback headlines; Email is not one of them.
const WATCHABLE_TASKS = [
  { name: 'linkedin', label: 'LinkedIn', activity: 'Running LinkedIn automation' },
  { name: 'easyApply', label: 'Easy Apply', activity: 'Searching & applying to jobs' },
  { name: 'jobReachOut', label: 'Job Reach Out', activity: 'Finding jobs & connecting' },
  { name: 'naukri', label: 'Naukri', activity: 'Running Naukri automation' },
  { name: 'foundit', label: 'Foundit', activity: 'Running Foundit automation' },
  { name: 'instahyre', label: 'Instahyre', activity: 'Running Instahyre automation' },
  { name: 'monster', label: 'Monster', activity: 'Running Monster automation' },
  { name: 'jobDiscovery', label: 'Career Pages', activity: 'Searching company career pages' },
];

// A manual "Run now" reports under `${name}Manual`; it is the same automation.
const taskOf = (automationTask) =>
  WATCHABLE_TASKS.find((t) => t.name === String(automationTask || '').replace(/Manual$/, '')) || null;

// Pick the orb animation that matches what the agent is actually doing, as the desktop does.
const orbStateFor = (label, isRunning) => {
  if (!isRunning) return 'listening';
  const text = (label || '').toLowerCase();
  if (text.includes('scan') || text.includes('search')) return 'searching';
  if (text.includes('messag') || text.includes('email') || text.includes('connect')) return 'composing';
  if (text.includes('apply') || text.includes('applic')) return 'working';
  if (text.includes('check') || text.includes('monitor') || text.includes('repl')) return 'solving';
  return 'working';
};

// The desktop's wording for the two edge cases of its countdown.
const formatNextRun = (targetMs) => {
  const ms = targetMs - Date.now();
  if (ms <= 0) return 'shortly';
  if (ms < 60000) return 'in under a minute';
  return formatCountdown(ms);
};

/** The running automation, or null; never claimed unless the app is reporting right now. */
function runningTaskOf(agent, online) {
  if (!online || !agent) return null;
  if (agent.activeRun) return taskOf(agent.activeRun.automationTask) || { name: agent.activeRun.automationTask, label: agent.activeRun.automationTask, activity: null };
  return WATCHABLE_TASKS.find((t) => agent.schedule?.[t.name]?.running) || null;
}

/** The soonest scheduled run among the watched automations, held back on the free plan as the desktop's gateNextRunAt does. */
function nextRunOf(agent, paid) {
  let soonest = null;
  for (const t of WATCHABLE_TASKS) {
    const s = flowState(t.name, agent, { paid });
    if (s.state !== 'scheduled' || !s.nextRunAt) continue;
    if (!soonest || s.nextRunAt < soonest.at) soonest = { label: t.label, at: s.nextRunAt };
  }
  return soonest;
}

// --- Total time saved --------------------------------------------------------
// The synced runs' total plus the in-flight run's elapsed time, so the number climbs live while the app reports a run.
const TimeSaved = ({ totalMs: baseMs, activeSince }) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!activeSince) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [activeSince]);

  // Unknown until the heartbeat has loaded; a zero would read as "nothing saved".
  if (baseMs == null) {
    return (
      <div className="hidden shrink-0 flex-col items-center px-2 text-center lg:flex">
        <span className="text-2xs font-semibold uppercase tracking-wider text-muted-foreground">you have saved</span>
        <span className="hd-dotrice mt-1 text-2xl font-bold leading-none text-muted-foreground">–</span>
      </div>
    );
  }

  const totalMs = baseMs + (activeSince ? Math.max(0, now - activeSince) : 0);
  const hours = Math.floor(totalMs / 3600000);
  const minutes = Math.floor(totalMs / 60000) % 60;
  const seconds = Math.floor(totalMs / 1000) % 60;
  const live = !!activeSince;

  return (
    <div className="hidden shrink-0 flex-col items-center px-2 text-center lg:flex">
      <span className="text-2xs font-semibold uppercase tracking-wider text-muted-foreground">
        you have saved
      </span>
      {/* hd-dotrice: the whole readout, letters included, is set in Dotrice, as on the desktop. */}
      <span className="hd-dotrice mt-1 text-2xl font-bold leading-none text-foreground">
        <AnimatedNumber value={hours} />h{' '}
        <AnimatedNumber value={minutes} format={{ minimumIntegerDigits: 2 }} />m
        {live && (
          <span className="text-muted-foreground">
            {' '}
            <AnimatedNumber value={seconds} format={{ minimumIntegerDigits: 2 }} />s
          </span>
        )}
      </span>
    </div>
  );
};

const AgentStatus = () => {
  const theme = useDashboardTheme();
  const { subscription } = useAuth();
  const { data: agent, error } = useAgent();
  // An unknown plan gates nothing, as the desktop's null free-tier status does.
  const paid = subscription ? !!subscription.hasActiveSubscription : true;

  const presence = agentPresence(agent);
  const online = presence === 'online';
  const runningTask = runningTaskOf(agent, online);
  const isRunning = !!runningTask;
  const activity = online ? agent?.activity || null : null;
  const nextRun = useMemo(() => (agent && online ? nextRunOf(agent, paid) : null), [agent, online, paid]);
  const activeSince = isRunning && agent?.activeRun?.startedAt ? new Date(agent.activeRun.startedAt).getTime() : null;

  const headline = useMemo(() => {
    if (!agent) return error ? "Couldn't check on your desktop app" : 'Checking on your desktop app…';
    if (isRunning) return activity || runningTask.activity || `${runningTask.label} is running`;
    if (presence === 'offline') return 'Desktop app offline';
    if (presence === 'never') return 'Desktop app not connected';
    return 'Standing by';
  }, [agent, error, isRunning, activity, runningTask, presence]);

  const subline = useMemo(() => {
    if (!agent) return error ? 'Retrying shortly.' : '';
    if (isRunning) return `${runningTask.label} is running now`;
    if (presence === 'offline') return `Last seen ${relativeTime(agent.lastSeenAt).toLowerCase()}. Nothing runs while the app is closed.`;
    if (presence === 'never') return "Open the HireDue desktop app to see what it's doing.";
    if (nextRun) return `Next up · ${nextRun.label} ${formatNextRun(nextRun.at)}`;
    return 'No automation scheduled';
  }, [agent, error, isRunning, runningTask, presence, nextRun]);

  const orbState = orbStateFor(activity || runningTask?.activity, isRunning);

  return (
    <div className="hd-ui rounded-lg border border-border bg-card">
      <div className="flex items-center gap-4 px-5 py-4">
        {/* Standing by still breathes, slowly; an app that is not reporting holds still so it does not read as alive. */}
        <ThinkingOrb
          state={orbState}
          size={64}
          theme={theme}
          speed={isRunning ? 1.15 : 0.3}
          paused={!online}
          aria-label={headline}
          className="shrink-0"
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-base font-semibold text-foreground">{headline}</span>
            {isRunning && (
              <Badge variant="secondary" className="shrink-0 font-medium">
                {runningTask.label}
              </Badge>
            )}
          </div>
          {subline && <p className="mt-1 truncate text-sm text-muted-foreground">{subline}</p>}
        </div>

        <TimeSaved totalMs={agent ? agent.totalRuntimeMs ?? null : null} activeSince={activeSince} />

        {/* The desktop's actions column (Watch live, notifications) has nothing read-only to hold, but keeps the counter centred. */}
        <div className="flex flex-1 items-center justify-end gap-2" />
      </div>
    </div>
  );
};

export default AgentStatus;
