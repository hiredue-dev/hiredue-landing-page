"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import clsx from "clsx";
import { useAuth } from "@/features/auth/context/AuthContext.jsx";
import { useAuthModal } from "@/features/auth/components/FloatingAuthModal.jsx";
import { FreeCouponBanner } from "@/features/free-coupon/FreeCouponBanner.jsx";
import { useFreeCoupon } from "@/features/free-coupon/useFreeCoupon.js";
import { nav } from "@/lib/navigation-content";
import { Button } from "@/components/site/ui/Button";
import { spring } from "@/lib/motion";

const sectionIds = ["features", "how-it-works", "pricing"];

export function Navbar() {
  const [active, setActive] = useState(null);
  const [open, setOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [scrolledAway, setScrolledAway] = useState(false);
  const userMenuRef = useRef(null);
  const menuButtonRef = useRef(null);
  const mobileMenuRef = useRef(null);

  const router = useRouter();
  const { isAuthenticated, user, logout } = useAuth();
  const { showModal } = useAuthModal();

  /* Every hash target lives on the home page, so off-home the same hashes have
     to be prefixed with `/` to get there first. Real routes pass through. */
  const pathname = usePathname();
  const to = (href) =>
    pathname === "/" || href === "#" || !href.startsWith("#")
      ? href
      : `/${href}`;

  /* Highlight the pill for whichever section owns the middle of the screen. */
  useEffect(() => {
    const targets = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el) => Boolean(el));

    const onScroll = () => {
      const mid = window.innerHeight / 2;
      let current = null;
      for (const el of targets) {
        const { top, bottom } = el.getBoundingClientRect();
        if (top <= mid && bottom >= mid) current = el.id;
      }
      setActive(current);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* Slide the bar away while scrolling down, back as soon as the visitor
     scrolls up. Small moves (trackpad jitter, momentum settling) are ignored,
     and it always shows near the top of the page. */
  useEffect(() => {
    const TOP = 80;
    const JITTER = 8;
    let lastY = window.scrollY;
    let frame = 0;

    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const y = window.scrollY;
        if (y < TOP) {
          setScrolledAway(false);
          lastY = y;
          return;
        }
        const delta = y - lastY;
        if (Math.abs(delta) < JITTER) return;
        setScrolledAway(delta > 0);
        lastY = y;
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  /* never hide with a menu open, nor with a coupon's result unread: signing in lands on #pricing, which scrolls the bar away */
  const { redeemed, error: couponError } = useFreeCoupon();
  const hidden = scrolledAway && !open && !userMenuOpen && !redeemed && !couponError;

  /* The header is fixed, so the page has to be moved down by the coupon bar's height or the bar covers its top. */
  const bannerRef = useRef(null);
  const [bannerHeight, setBannerHeight] = useState(0);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setBannerHeight(entry.contentRect.height));
    observer.observe(bannerRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  /* Mobile menu: focus its first link on open, and hand focus back to the
     menu button on close (unless it already moved on, e.g. to the sign-up
     modal or a new page). */
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open) {
      mobileMenuRef.current?.querySelector("a, button")?.focus({ preventScroll: true });
    } else if (wasOpen.current) {
      const active = document.activeElement;
      if (!active || active === document.body || mobileMenuRef.current?.contains(active)) {
        menuButtonRef.current?.focus({ preventScroll: true });
      }
    }
    wasOpen.current = open;
  }, [open]);

  /* Escape closes whichever menu is open */
  useEffect(() => {
    if (!open && !userMenuOpen) return;
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      setUserMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, userMenuOpen]);

  /* close both menus whenever the route changes */
  useEffect(() => {
    setOpen(false);
    setUserMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!userMenuOpen) return;
    const onClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [userMenuOpen]);

  const handleLogout = async () => {
    await logout();
    setUserMenuOpen(false);
    setOpen(false);
    router.replace("/");
  };

  const initial = (user?.email || "?").slice(0, 1).toUpperCase();

  return (
    <>
      {/* The header slides out of view on scroll-down (transform); the load-in
          animation lives on the wrapper below, since a CSS animation on the
          same element would pin its transform. Keyboard focus landing in the
          bar brings it back. */}
      <header
        onFocusCapture={() => setScrolledAway(false)}
        className={clsx(
          "fixed inset-x-0 top-0 z-50 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          hidden && "-translate-y-full",
        )}
      >
        <div ref={bannerRef}>
          <FreeCouponBanner />
        </div>
        {/* 1120 rather than the template's 940: the old six links measured
            ~603px in the browser and ran into the logo at 940. The five now
            come to roughly 440px (estimated from the old measurement), which
            leaves room for "Log in" + the CTA from lg up. */}
        {/* CSS load-in (globals.css `.appear`), so the bar is never invisible
            before hydration */}
        <div
          style={{ "--appear-delay": "0.1s", "--appear-y": "10px", "--appear-duration": "0.6s" }}
          className="appear mx-auto w-full max-w-[1120px] px-[30px] py-5"
        >
          {/*
           * Logo stays its natural width, always left-aligned. Only the right
           * slot gets a fixed width at lg+, since that's the side whose content
           * actually changes ("Log in" + the CTA vs. the signed-in avatar,
           * ~258px vs ~70px) — reserving its widest footprint keeps the bar
           * from resizing when auth state flips.
           *
           * The nav sits between them as a flex-1 track and centers itself
           * within whatever room that leaves. Centering it on the bar's full
           * width instead (e.g. via absolute + left-1/2) looks centered on
           * paper, but the logo is much narrower than its old reserved column
           * while the CTA nearly fills its own — so the nav ended up hugging
           * the CTA with barely any gap, and floating far from the logo with a
           * huge one. Centering within the real remaining space avoids that.
           */}
          <div className="flex items-center gap-5 rounded-[10px] bg-white p-2.5 shadow-[0_0_0_4px_rgba(221,229,237,0.7)]">
            <Link href="/" className="flex shrink-0 items-center pl-1.5">
              <Image
                src="/assets/Brand_logos/full_logo_dark.svg"
                alt={nav.brand}
                width={260}
                height={64}
                priority
                className="h-6 w-auto"
              />
            </Link>

            <nav className="hidden min-w-0 flex-1 items-center justify-center gap-0.5 lg:flex">
              {nav.links.map((link) => {
                const id = link.href.replace("#", "");
                const isActive = link.href.startsWith("#")
                  ? active === id
                  : pathname === link.href;
                return (
                  <NavLink
                    key={link.label}
                    href={to(link.href)}
                    className={clsx(
                      "rounded-full px-3.5 py-2 text-center text-[15px] leading-[1.3] font-semibold whitespace-nowrap transition-colors duration-300",
                      isActive
                        ? "bg-surface text-ink"
                        : "text-dim hover:bg-surface hover:text-ink",
                    )}
                  >
                    {link.label}
                  </NavLink>
                );
              })}
            </nav>

            <div className="hidden lg:flex lg:w-[264px] lg:shrink-0 lg:items-center lg:justify-end">
              {isAuthenticated ? (
                <div ref={userMenuRef} className="relative">
                  <button
                    type="button"
                    aria-haspopup="menu"
                    aria-expanded={userMenuOpen}
                    aria-label="Account menu"
                    onClick={() => setUserMenuOpen((v) => !v)}
                    className="flex items-center gap-2 rounded-full bg-surface p-1 pr-3 transition-colors duration-300 hover:bg-line"
                  >
                    <span className="grid size-7 place-items-center rounded-full bg-brand text-[13px] font-semibold text-white">
                      {initial}
                    </span>
                    <Chevron open={userMenuOpen} />
                  </button>

                  <AnimatePresence>
                    {userMenuOpen && (
                      <motion.div
                        role="menu"
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={spring(0.3)}
                        className="absolute top-[calc(100%+10px)] right-0 min-w-[220px] rounded-[10px] bg-white p-1.5 shadow-[0_0_0_4px_rgba(221,229,237,0.7)]"
                      >
                        <p className="truncate px-3 py-2 text-[13px] leading-[1.3] font-medium text-dim">
                          {user?.email}
                        </p>
                        <MenuLink href="/account">Account</MenuLink>
                        <MenuLink href="/download">Download app</MenuLink>
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full rounded-[6px] px-3 py-2 text-left text-[15px] leading-[1.3] font-semibold text-ink transition-colors duration-300 hover:bg-surface"
                        >
                          Log out
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="flex items-center gap-1">
                  {/* returning users get their own way in — the CTA only opens sign-up */}
                  <button
                    type="button"
                    onClick={() => showModal({ view: "signin" })}
                    className="hidden rounded-full px-3.5 py-2.5 text-[14px] leading-[1.3] font-semibold whitespace-nowrap text-ink transition-colors duration-300 hover:bg-surface lg:inline-flex"
                  >
                    {nav.login.label}
                  </button>
                  <Button size="sm" onClick={() => showModal({ view: "signup" })}>
                    {nav.cta.label}
                  </Button>
                </div>
              )}
            </div>

            <button
              type="button"
              ref={menuButtonRef}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((v) => !v)}
              className="ml-auto grid size-9 place-items-center rounded-full bg-surface lg:hidden"
            >
              <span className="relative block h-3 w-4">
                <motion.span
                  animate={open ? { rotate: 45, y: 5 } : { rotate: 0, y: 0 }}
                  transition={spring(0.35)}
                  className="absolute inset-x-0 top-0 h-0.5 rounded-full bg-ink"
                />
                <motion.span
                  animate={open ? { opacity: 0 } : { opacity: 1 }}
                  transition={{ duration: 0.15 }}
                  className="absolute inset-x-0 top-[5px] h-0.5 rounded-full bg-ink"
                />
                <motion.span
                  animate={open ? { rotate: -45, y: -5 } : { rotate: 0, y: 0 }}
                  transition={spring(0.35)}
                  className="absolute inset-x-0 top-[10px] h-0.5 rounded-full bg-ink"
                />
              </span>
            </button>
          </div>

          <AnimatePresence>
            {open && (
              <motion.nav
                ref={mobileMenuRef}
                id="mobile-menu"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={spring(0.4)}
                className="mt-2.5 flex flex-col gap-1 rounded-[10px] bg-white p-2.5 shadow-[0_0_0_4px_rgba(221,229,237,0.7)] lg:hidden"
              >
                {nav.links.map((link) => (
                  <NavLink
                    key={link.label}
                    href={to(link.href)}
                    onClick={() => setOpen(false)}
                    className="rounded-full px-4 py-2.5 text-[16px] font-semibold text-dim"
                  >
                    {link.label}
                  </NavLink>
                ))}

                {isAuthenticated ? (
                  <>
                    <NavLink
                      href="/account"
                      onClick={() => setOpen(false)}
                      className="rounded-full px-4 py-2.5 text-[16px] font-semibold text-dim"
                    >
                      Account
                    </NavLink>
                    <NavLink
                      href="/download"
                      onClick={() => setOpen(false)}
                      className="rounded-full px-4 py-2.5 text-[16px] font-semibold text-dim"
                    >
                      Download app
                    </NavLink>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="rounded-full px-4 py-2.5 text-left text-[16px] font-semibold text-dim"
                    >
                      Log out
                    </button>
                  </>
                ) : (
                  <div className="flex flex-col gap-1.5 pt-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        showModal({ view: "signin" });
                      }}
                      className="inline-flex w-full items-center justify-center rounded-full bg-surface py-3 px-6 text-[14px] font-semibold leading-[1.3] text-ink"
                    >
                      {nav.login.label}
                    </button>
                    <Button
                      size="sm"
                      className="w-full"
                      onClick={() => {
                        setOpen(false);
                        showModal({ view: "signup" });
                      }}
                    >
                      {nav.cta.label}
                    </Button>
                  </div>
                )}
              </motion.nav>
            )}
          </AnimatePresence>
        </div>
      </header>
      <div aria-hidden style={{ height: bannerHeight }} />

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[10px] lg:hidden"
          />
        )}
      </AnimatePresence>
    </>
  );
}

/* ------------------------------------------------------------------ */

/** Routes go through the router; in-page hashes stay plain anchors. */
function NavLink({ href, className, onClick, children }) {
  if (href.startsWith("#")) {
    return (
      <a href={href} className={className} onClick={onClick}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className} onClick={onClick}>
      {children}
    </Link>
  );
}

function MenuLink({ href, children }) {
  return (
    <Link
      href={href}
      className="block rounded-[6px] px-3 py-2 text-[15px] leading-[1.3] font-semibold text-ink transition-colors duration-300 hover:bg-surface"
    >
      {children}
    </Link>
  );
}

function Chevron({ open }) {
  return (
    <motion.svg
      width="10"
      height="6"
      viewBox="0 0 10 6"
      fill="none"
      aria-hidden
      animate={{ rotate: open ? 180 : 0 }}
      transition={spring(0.3)}
    >
      <path
        d="M1 1L5 5L9 1"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-ink"
      />
    </motion.svg>
  );
}
