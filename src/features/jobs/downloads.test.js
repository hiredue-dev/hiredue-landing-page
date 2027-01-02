import { describe, expect, it } from "vitest";
import { detectPlatform, isPhone, PLATFORMS, SETUP, startedPath } from "./downloads.js";

describe("detectPlatform", () => {
  it("picks the build this computer can run, and nothing on a phone", () => {
    expect(detectPlatform("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/129.0")).toBe("windows");
    expect(detectPlatform("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15")).toBe("mac-arm");
    expect(detectPlatform("Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X)")).toBeNull();
    expect(detectPlatform("Mozilla/5.0 (X11; Linux x86_64)")).toBeNull();
  });

  // A download counted on a phone would start someone's free days on a device that cannot run the app.
  it("knows a phone or tablet, including an iPad that calls itself a Mac", () => {
    const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15";
    expect(isPhone("Mozilla/5.0 (Linux; Android 14; Pixel 8) Mobile Safari/537.36", 5)).toBe(true);
    expect(isPhone("Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X)", 5)).toBe(true);
    expect(isPhone(mac, 5)).toBe(true);
    expect(isPhone(mac, 0)).toBe(false);
    expect(isPhone("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/129.0", 10)).toBe(false);
  });

  it("names the build and the job in the address that starts a download", () => {
    expect(startedPath()).toBe("/download/started");
    expect(startedPath({ jobId: 42, build: "windows" })).toBe("/download/started?job=42&build=windows");
  });

  // The download-started page looks these up by key; a build without setup steps would render an empty list.
  it("every build has setup steps for its system", () => {
    for (const p of PLATFORMS) expect(SETUP[p.os]?.length).toBeGreaterThan(0);
    expect(PLATFORMS.map((p) => p.key)).toContain(detectPlatform("Windows NT"));
    expect(PLATFORMS.map((p) => p.key)).toContain(detectPlatform("Macintosh"));
  });
});
