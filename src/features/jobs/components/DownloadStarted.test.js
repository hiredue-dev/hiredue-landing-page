import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const auth = { isAuthenticated: false, isLoading: false, refreshSubscription: vi.fn(async () => null) };
const modal = { showModal: vi.fn(), isOpen: false };
const reportAppDownloaded = vi.fn(async () => ({ success: true }));
let search = "";
let pathname = "/download/started";

vi.hoisted(() => {
  process.env.NEXT_PUBLIC_DOWNLOAD_MAC_ARM = "https://files.test/HireDue.dmg";
  process.env.NEXT_PUBLIC_DOWNLOAD_WINDOWS = "https://files.test/HireDue.exe";
  globalThis.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(search), usePathname: () => pathname }));
vi.mock("next/link", () => ({ default: ({ children, ...props }) => createElement("a", props, children) }));
vi.mock("@/features/auth/context/AuthContext.jsx", () => ({ useAuth: () => auth }));
vi.mock("@/features/auth/components/FloatingAuthModal.jsx", () => ({ useAuthModal: () => modal }));
vi.mock("@/features/subscription/services/subscriptionService.js", () => ({ reportAppDownloaded: () => reportAppDownloaded() }));
vi.mock("@/components/site/ui/YouTubeEmbed", () => ({ YouTubeEmbed: () => null }));
vi.mock("@/lib/analytics", () => ({ EVENTS: {}, trackEvent: vi.fn() }));

import { DownloadStarted } from "./DownloadStarted.jsx";
import { InstallerLink } from "./InstallerLink.jsx";
import { PLATFORMS } from "../downloads.js";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/129.0";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X)";

let box;
let root;
const draw = (element) => act(async () => root.render(element));
const frame = () => box.querySelector("iframe")?.getAttribute("src");
const on = (userAgent) => vi.spyOn(navigator, "userAgent", "get").mockReturnValue(userAgent);

beforeEach(() => {
  Object.assign(auth, { isAuthenticated: false, isLoading: false });
  modal.isOpen = false;
  modal.showModal.mockClear();
  reportAppDownloaded.mockClear();
  search = "";
  pathname = "/download/started";
  box = document.body.appendChild(document.createElement("div"));
  root = createRoot(box);
  on(WINDOWS);
});

afterEach(async () => {
  await act(async () => root.unmount());
  box.remove();
  vi.restoreAllMocks();
});

describe("DownloadStarted", () => {
  it("starts and reports the installer once for a signed-in visitor", async () => {
    auth.isAuthenticated = true;
    await draw(createElement(DownloadStarted));
    await draw(createElement(DownloadStarted));
    expect(frame()).toBe("https://files.test/HireDue.exe");
    expect(reportAppDownloaded).toHaveBeenCalledTimes(1);
    expect(modal.showModal).not.toHaveBeenCalled();
  });

  it("asks a signed-out visitor for an account, then downloads once there is one", async () => {
    search = "job=42&build=mac-arm";
    await draw(createElement(DownloadStarted));
    expect(frame()).toBeUndefined();
    expect(reportAppDownloaded).not.toHaveBeenCalled();
    expect(modal.showModal).toHaveBeenCalledWith({ view: "signup", redirectTo: "/download/started?job=42&build=mac-arm" });

    auth.isAuthenticated = true;
    await draw(createElement(DownloadStarted));
    expect(frame()).toBe("https://files.test/HireDue.dmg");
    expect(reportAppDownloaded).toHaveBeenCalledTimes(1);
  });

  it("does neither while it is still unknown whether the visitor is signed in", async () => {
    auth.isLoading = true;
    await draw(createElement(DownloadStarted));
    expect(modal.showModal).not.toHaveBeenCalled();
    expect(frame()).toBeUndefined();
  });

  it("does not ask again after the sign-up was closed, nor when signing out after the download", async () => {
    await draw(createElement(DownloadStarted));
    await draw(createElement(DownloadStarted));
    expect(modal.showModal).toHaveBeenCalledTimes(1);

    auth.isAuthenticated = true;
    await draw(createElement(DownloadStarted));
    auth.isAuthenticated = false;
    await draw(createElement(DownloadStarted));
    expect(modal.showModal).toHaveBeenCalledTimes(1);
  });

  it("starts and reports nothing on a phone", async () => {
    on(IPHONE);
    auth.isAuthenticated = true;
    await draw(createElement(DownloadStarted));
    expect(frame()).toBeUndefined();
    expect(reportAppDownloaded).not.toHaveBeenCalled();
  });
});

describe("InstallerLink", () => {
  const build = PLATFORMS.find((p) => p.key === "windows");
  const click = async () => {
    const event = new MouseEvent("click", { bubbles: true, cancelable: true });
    // jsdom cannot navigate; this stands in for the browser's default after React has had its say.
    let prevented;
    const last = (e) => {
      prevented = e.defaultPrevented;
      e.preventDefault();
    };
    document.addEventListener("click", last, { once: true });
    await act(async () => box.querySelector("a").dispatchEvent(event));
    return prevented;
  };

  it("keeps the file's address off the page and asks for an account when signed out", async () => {
    pathname = "/download";
    await draw(createElement(InstallerLink, { build }, "Download"));
    expect(box.innerHTML).not.toContain("files.test");
    expect(await click()).toBe(true);
    expect(modal.showModal).toHaveBeenCalledWith({ view: "signup", redirectTo: "/download/started?build=windows" });
  });

  it("goes to the started page without asking while the session loads", async () => {
    pathname = "/download";
    auth.isLoading = true;
    await draw(createElement(InstallerLink, { build }, "Download"));
    expect(await click()).toBe(false);
    expect(box.querySelector("a").getAttribute("href")).toBe("/download/started?build=windows");
    expect(modal.showModal).not.toHaveBeenCalled();
  });

  it("downloads and reports when signed in, even if the report fails", async () => {
    auth.isAuthenticated = true;
    reportAppDownloaded.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await draw(createElement(InstallerLink, { build }, "Download"));
    expect(box.querySelector("a").getAttribute("href")).toBe("https://files.test/HireDue.exe");
    expect(await click()).toBe(false);
    expect(reportAppDownloaded).toHaveBeenCalledTimes(1);
  });

  it("does not report a phone's download", async () => {
    on(IPHONE);
    auth.isAuthenticated = true;
    await draw(createElement(InstallerLink, { build }, "Download"));
    await click();
    expect(reportAppDownloaded).not.toHaveBeenCalled();
  });
});
