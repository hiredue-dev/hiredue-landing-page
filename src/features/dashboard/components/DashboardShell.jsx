"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Briefcase,
  CalendarClock,
  ChevronRight,
  ChevronsUpDown,
  CreditCard,
  Eye,
  FilePenLine,
  Globe,
  Handshake,
  Inbox,
  LayoutDashboard,
  LifeBuoy,
  Linkedin,
  LogOut,
  Mail,
  Megaphone,
  MessageSquareText,
  MessagesSquare,
  Monitor,
  Moon,
  Settings as SettingsIcon,
  SquareKanban,
  Sun,
  User as UserIcon,
  Zap,
} from "lucide-react";
import { useAuth } from "@/features/auth/context/AuthContext";
import { useAuthModal } from "@/features/auth/components/FloatingAuthModal";
import { ResourceCacheProvider, useResource } from "../hooks/useResource.js";
import { getAgent, getProfile } from "../services/dashboardService.js";
import { agentPresence } from "../rules.js";
import { relativeTime } from "../metrics.js";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
} from "../shadcn/sidebar.jsx";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../shadcn/dropdown-menu.jsx";

// The signed-in dashboard's frame, rebuilt from the desktop app's (DashboardPage + AppSidebar): sidebar, plan strip, scrolling page. Pages inside it only read.

// The desktop's sidebar, same order, labels and icons; paths are relative to the dashboard's base.
const NAV_ITEMS = [
  { path: "/", label: "Dashboard", icon: LayoutDashboard },
  { path: "/posts", label: "LinkedIn Posts", icon: Megaphone },
  { path: "/outreach", label: "Outreach", icon: Handshake },
  { path: "/jobs", label: "Jobs", icon: Briefcase },
  { path: "/pipeline", label: "Pipeline", icon: SquareKanban },
  { path: "/tailor-resume", label: "Tailor Resume", icon: FilePenLine },
  { path: "/schedule", label: "Schedule", icon: CalendarClock },
  { path: "/inbox", label: "Inbox", icon: Inbox },
  {
    label: "Messaging",
    icon: MessagesSquare,
    children: [
      { path: "/messaging/linkedin", label: "LinkedIn", icon: Linkedin },
      { path: "/messaging/email", label: "Email", icon: Mail },
      { path: "/messaging/templates", label: "Templates", icon: MessageSquareText },
    ],
  },
];

// The desktop beats every 30 seconds, so polling faster would only repeat the same answer.
const AGENT_REFRESH_MS = 30_000;

const AgentContext = createContext(null);
const LinksContext = createContext({ href: (p) => p, site: (p) => p });

/** The agent's last report (schedule, live run, switches) for any page in the dashboard. */
export function useAgent() {
  return useContext(AgentContext);
}

/** Paths for links: href() to another dashboard page, site() to a marketing page such as /account. */
export function useDashboardLinks() {
  return useContext(LinksContext);
}

const BASE = "/dashboard";
const LINKS = {
  base: BASE,
  href: (path) => (path === "/" ? BASE : `${BASE}${path}`),
  site: (path) => path,
};

export function DashboardShell({ children }) {
  const links = LINKS;
  const { isAuthenticated, isLoading } = useAuth();
  const { showModal } = useAuthModal();
  const signedOut = !isLoading && !isAuthenticated;

  const signIn = useCallback(() => {
    showModal({ view: "signin", redirectTo: window.location.pathname });
  }, [showModal]);

  useEffect(() => {
    if (signedOut) signIn();
  }, [signedOut, signIn]);

  return (
    <LinksContext.Provider value={links}>
      <ThemeProvider>
        {isLoading ? (
          <div aria-busy="true" aria-label="Loading your dashboard" className="h-svh bg-sidebar" />
        ) : signedOut ? (
          <SignedOut onSignIn={signIn} site={links.site} />
        ) : (
          <ResourceCacheProvider>
            <SignedInShell>{children}</SignedInShell>
          </ResourceCacheProvider>
        )}
      </ThemeProvider>
    </LinksContext.Provider>
  );
}

function SignedInShell({ children }) {
  const agent = useResource("agent", getAgent, { refreshMs: AGENT_REFRESH_MS });

  return (
    <AgentContext.Provider value={agent}>
      {/* h-svh, as on the desktop: pages that fill their parent scroll inside it instead of growing the document. */}
      <SidebarProvider className="h-svh overflow-hidden">
        <AppSidebar />
        <SidebarInset className="hd-ui min-w-0 overflow-hidden">
          <ViewOnlyBanner agent={agent} />
          <PlanBanner />
          <div className="glassy-scrollbar min-h-0 flex-1 overflow-y-auto">{children}</div>
        </SidebarInset>
      </SidebarProvider>
    </AgentContext.Provider>
  );
}

/* ---------------------------------------------------------------- */
/*  Theme (desktop ThemeContext + ThemeToggle)                       */
/* ---------------------------------------------------------------- */

const THEME_KEY = "hd-theme";
const PREFERENCES = ["system", "light", "dark"];
const SYSTEM_DARK = "(prefers-color-scheme: dark)";
const ThemeContext = createContext({ preference: "system", setPreference: () => {} });

function readPreference() {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    return PREFERENCES.includes(stored) ? stored : "system";
  } catch {
    return "system";
  }
}

function ThemeProvider({ children }) {
  const [preference, setPreferenceState] = useState("system");
  const [systemIsDark, setSystemIsDark] = useState(false);

  useEffect(() => {
    setPreferenceState(readPreference());
    const query = window.matchMedia(SYSTEM_DARK);
    setSystemIsDark(query.matches);
    const onChange = (event) => setSystemIsDark(event.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  const theme = preference === "system" ? (systemIsDark ? "dark" : "light") : preference;
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  // The marketing pages have no dark theme; leave the attribute behind only while the dashboard is mounted.
  useEffect(() => () => delete document.documentElement.dataset.theme, []);

  const setPreference = useCallback((next) => {
    if (!PREFERENCES.includes(next)) return;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Storage can be unavailable; the choice still holds for this visit.
    }
    setPreferenceState(next);
  }, []);

  const value = useMemo(() => ({ preference, setPreference }), [preference, setPreference]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

const THEME_OPTIONS = [
  { value: "system", label: "System", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

function ThemeToggle() {
  const { preference, setPreference } = useContext(ThemeContext);
  return (
    <div role="radiogroup" aria-label="Theme" className="inline-flex items-center gap-0.5 rounded-full border border-border bg-muted p-0.5">
      {THEME_OPTIONS.map(({ value, label, icon: Icon }) => {
        const selected = preference === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={label}
            title={label}
            onClick={() => setPreference(value)}
            className={`grid size-6 cursor-pointer place-items-center rounded-full p-0 transition-colors duration-150 ${
              selected ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon className="size-3.5" />
          </button>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------- */
/*  Sidebar (desktop AppSidebar)                                     */
/* ---------------------------------------------------------------- */

// The desktop's PlanBadge: inline styles so it looks the same inside and outside the hd-ui scope.
const PLAN_TONE = {
  free: { color: "var(--hd-indigo-700)", background: "color-mix(in srgb, var(--hd-indigo-500) 14%, transparent)", border: "color-mix(in srgb, var(--hd-indigo-600) 28%, transparent)" },
  trial: { color: "var(--hd-amber-700)", background: "color-mix(in srgb, var(--hd-amber-400) 18%, transparent)", border: "color-mix(in srgb, var(--hd-amber-600) 30%, transparent)" },
  pro: { color: "var(--hd-green-700)", background: "color-mix(in srgb, var(--hd-green-500) 16%, transparent)", border: "color-mix(in srgb, var(--hd-green-600) 30%, transparent)" },
};

// Same rule as the desktop's resolvePlan: a running trial is entitled but is not called Pro.
function resolvePlan(subscription) {
  if (subscription == null) return null;
  if (!subscription.hasActiveSubscription) return { key: "free", label: "Free" };
  if (subscription.accessType === "trial") return { key: "trial", label: "Trial" };
  return { key: "pro", label: "Pro" };
}

function PlanBadge() {
  const { subscription } = useAuth();
  const plan = resolvePlan(subscription);
  // Unknown until the plan loads; flashing "Free" at a paying user is worse than showing nothing.
  if (!plan) return null;
  const tone = PLAN_TONE[plan.key];
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        flexShrink: 0,
        padding: "0.0625rem 0.375rem",
        borderRadius: "9999px",
        fontSize: "0.625rem",
        fontWeight: 700,
        letterSpacing: "0.02em",
        lineHeight: 1.4,
        textTransform: "uppercase",
        color: tone.color,
        background: tone.background,
        border: `1px solid ${tone.border}`,
        whiteSpace: "nowrap",
      }}
    >
      {plan.label}
    </span>
  );
}

function AppSidebar() {
  const { user, logout } = useAuth();
  // The ID token has no name; the desktop shows the synced user's, so read it from the profile.
  const profile = useResource("profile", getProfile);
  const fullName = profile.data?.user?.fullName;
  const { base, href, site } = useDashboardLinks();
  const pathname = usePathname() || "/";
  // The page's path inside the dashboard, whichever host serves it.
  const current = base && pathname.startsWith(base) ? pathname.slice(base.length) || "/" : pathname;
  const isActive = (path) => current === path;

  const messaging = NAV_ITEMS.find((item) => item.children);
  const messagingChildActive = messaging.children.some((child) => isActive(child.path));
  const [messagingOpen, setMessagingOpen] = useState(messagingChildActive);
  const messagingExpanded = messagingOpen || messagingChildActive;
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;
  // The phone sheet stays open over the page unless a nav choice closes it.
  const closeOnPhone = () => isMobile && setOpenMobile(false);

  const signOut = async () => {
    await logout();
    window.location.assign(site("/"));
  };

  return (
    <Sidebar collapsible="icon" variant="inset" className="hd-ui">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <div className="group/brand relative flex items-center gap-2 py-2">
              <div className="aspect-square size-8 shrink-0 overflow-hidden rounded-lg bg-black transition-opacity duration-150 group-data-[collapsible=icon]:group-hover/brand:opacity-0 group-data-[collapsible=icon]:group-has-[:focus-visible]/brand:opacity-0">
                {/* eslint-disable-next-line @next/next/no-img-element -- a 32px SVG mark, no optimisation to gain */}
                <img src="/assets/hiredue-mark.svg" alt="HireDue" className="size-full object-cover" />
              </div>
              <div className="grid min-w-0 flex-1 text-left leading-tight transition-opacity duration-240 ease-panel group-data-[collapsible=icon]:opacity-0">
                <span className="truncate text-sm font-semibold">HireDue</span>
                <span className="truncate text-xs text-muted-foreground">Job search agent</span>
              </div>
              <SidebarTrigger className="shrink-0 group-data-[collapsible=icon]:absolute group-data-[collapsible=icon]:top-2 group-data-[collapsible=icon]:left-0 group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:opacity-0 group-data-[collapsible=icon]:group-hover/brand:opacity-100 group-data-[collapsible=icon]:focus-visible:opacity-100" />
            </div>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                if (!item.children) {
                  return (
                    <SidebarMenuItem key={item.label}>
                      <SidebarMenuButton asChild isActive={isActive(item.path)} tooltip={item.label}>
                        <Link href={href(item.path)} onClick={closeOnPhone}>
                          <Icon />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                }

                // The icon rail hides inline sub-items, so its children open in a menu beside the icon instead.
                if (collapsed) {
                  return (
                    <SidebarMenuItem key={item.label}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <SidebarMenuButton isActive={messagingChildActive} tooltip={item.label}>
                            <Icon />
                            <span>{item.label}</span>
                          </SidebarMenuButton>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent side="right" align="start" sideOffset={8} className="hd-ui min-w-44 hd-dark:border-border">
                          <DropdownMenuLabel>{item.label}</DropdownMenuLabel>
                          {item.children.map((child) => {
                            const ChildIcon = child.icon;
                            const active = isActive(child.path);
                            return (
                              <DropdownMenuItem key={child.path} asChild aria-current={active ? "page" : undefined} className={active ? "bg-accent font-medium" : undefined}>
                                <Link href={href(child.path)}>
                                  <ChildIcon className="size-4" />
                                  {child.label}
                                </Link>
                              </DropdownMenuItem>
                            );
                          })}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </SidebarMenuItem>
                  );
                }

                return (
                  <SidebarMenuItem key={item.label}>
                    <SidebarMenuButton isActive={messagingChildActive} tooltip={item.label} onClick={() => setMessagingOpen((open) => !open)}>
                      <Icon />
                      <span>{item.label}</span>
                      <ChevronRight className={`ml-auto transition-transform duration-200 ${messagingExpanded ? "rotate-90" : ""}`} />
                    </SidebarMenuButton>
                    {messagingExpanded && (
                      <SidebarMenuSub>
                        {item.children.map((child) => {
                          const ChildIcon = child.icon;
                          return (
                            <SidebarMenuSubItem key={child.path}>
                              <SidebarMenuSubButton asChild isActive={isActive(child.path)}>
                                <Link href={href(child.path)} onClick={closeOnPhone}>
                                  <ChildIcon />
                                  <span>{child.label}</span>
                                </Link>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          );
                        })}
                      </SidebarMenuSub>
                    )}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Support">
              <a href={site("/contact")}>
                <LifeBuoy />
                <span>Support</span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={isActive("/settings")} tooltip="Settings">
              <Link href={href("/settings")} onClick={closeOnPhone}>
                <SettingsIcon />
                <span>Settings</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

        <SidebarSeparator />

        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton size="lg" tooltip={fullName || "Account"} className="data-[state=open]:bg-sidebar-accent">
                  <div className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-muted-foreground">
                    <UserIcon className="size-4" />
                  </div>
                  <div className="grid min-w-0 flex-1 text-left leading-tight">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate text-sm font-medium">{fullName || "Account"}</span>
                      <PlanBadge />
                    </span>
                    <span className="truncate text-xs text-muted-foreground">{user?.email || ""}</span>
                  </div>
                  <ChevronsUpDown className="ml-auto size-4" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" className="hd-ui w-(--radix-dropdown-menu-trigger-width) min-w-56 hd-dark:border-border">
                {/* A plain row, not a menu item: choosing a theme must not close the menu. */}
                <div className="flex items-center justify-between gap-3 px-2 py-1.5 text-sm">
                  <span>Theme</span>
                  <ThemeToggle />
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <a href={site("/account")}>
                    <CreditCard className="size-4" />
                    Plan and billing
                  </a>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <a href={site("/")}>
                    <Globe className="size-4" />
                    hiredue.com
                  </a>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onClick={signOut}>
                  <LogOut className="size-4" />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

/* ---------------------------------------------------------------- */
/*  Strips above the page (desktop PlanBanner's look)                */
/* ---------------------------------------------------------------- */

function Strip({ tone, icon: Icon, children, action }) {
  return (
    <div
      role="status"
      style={{
        display: "flex",
        alignItems: "center",
        gap: "0.75rem",
        margin: "1rem 1.5rem 0",
        padding: "0.75rem 1rem",
        borderRadius: "var(--radius-lg)",
        background: tone.surface,
        border: `1px solid ${tone.border}`,
        color: tone.accent,
        fontSize: "0.875rem",
        fontWeight: 500,
      }}
    >
      <Icon size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
      <span style={{ flex: 1, minWidth: 0 }}>{children}</span>
      {action}
    </div>
  );
}

const NEUTRAL = { surface: "var(--hd-gray-50)", border: "var(--hd-gray-200)", accent: "var(--hd-gray-600)" };
const FREE = { surface: "var(--hd-indigo-50)", border: "var(--hd-indigo-200)", accent: "var(--hd-indigo-700)" };

// The web view's one difference from the desktop: nothing here changes anything, and the agent may be on another machine.
function ViewOnlyBanner({ agent }) {
  const presence = agentPresence(agent.data);
  const status = !agent.data
    ? agent.error
      ? "Couldn't check on your desktop app. Retrying shortly."
      : "Checking on your desktop app…"
    : presence === "online"
      ? `Desktop app is running${agent.data.activity ? ` · ${agent.data.activity}` : ""}`
      : presence === "offline"
        ? `Desktop app last seen ${relativeTime(agent.data.lastSeenAt).toLowerCase()}. Numbers are as of its last sync.`
        : "Open the HireDue desktop app to see what it's doing.";
  return (
    <Strip tone={NEUTRAL} icon={Eye}>
      <span style={{ fontWeight: 600 }}>View only.</span> {status} Make changes in the desktop app.
    </Strip>
  );
}

function PlanBanner() {
  const { subscription } = useAuth();
  const { site } = useDashboardLinks();
  // Only once the plan is known: a paying user must never see the Free strip flash.
  if (!subscription || subscription.hasActiveSubscription) return null;
  return (
    <Strip
      tone={FREE}
      icon={Zap}
      action={
        <a
          href={site("/#pricing")}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.375rem",
            padding: "0.4375rem 0.875rem",
            borderRadius: "var(--radius-md)",
            border: `1px solid ${FREE.border}`,
            background: FREE.accent,
            color: "var(--hd-on-strong)",
            fontSize: "0.8125rem",
            fontWeight: 600,
            whiteSpace: "nowrap",
          }}
        >
          Upgrade
          <ArrowRight size={14} aria-hidden="true" />
        </a>
      }
    >
      You&apos;re on the Free plan — each automation runs once a week. Upgrade to unlock daily automations.
    </Strip>
  );
}

function SignedOut({ onSignIn, site }) {
  return (
    <section className="hd-ui flex h-svh flex-col items-center justify-center gap-3 bg-sidebar px-6 text-center">
      <div className="mb-2 size-12 overflow-hidden rounded-lg bg-black">
        {/* eslint-disable-next-line @next/next/no-img-element -- a small SVG mark */}
        <img src="/assets/hiredue-mark.svg" alt="HireDue" className="size-full object-cover" />
      </div>
      <h1 className="text-2xl font-semibold text-foreground">Log in to see your agent</h1>
      <p className="max-w-[420px] text-sm text-muted-foreground">
        Everything your HireDue desktop app has done (jobs, applications, outreach and messages) is here once you&apos;re signed in.
      </p>
      <button type="button" onClick={onSignIn} className="mt-2 inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90">
        Log in
      </button>
      <a href={site("/")} className="text-sm text-muted-foreground hover:text-foreground">
        Back to hiredue.com
      </a>
    </section>
  );
}
