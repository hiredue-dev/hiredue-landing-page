"use client";

// The dashboard's resolved theme ("light" | "dark"), read from the attribute the shell's theme switch writes on <html>.
import { useEffect, useState } from "react";

const read = () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

/** Stands in for the desktop's useTheme().theme; follows the shell's switch live. */
export function useDashboardTheme() {
  const [theme, setTheme] = useState("light");
  useEffect(() => {
    setTheme(read());
    const observer = new MutationObserver(() => setTheme(read()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);
  return theme;
}
