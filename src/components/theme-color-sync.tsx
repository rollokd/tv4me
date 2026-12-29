import { useTheme } from "next-themes";
import { useEffect } from "react";

// Matches --background in globals.css (oklch(1 0 0) and oklch(0.145 0 0)).
const COLORS = { light: "#ffffff", dark: "#0a0a0a" } as const;

/**
 * Keeps <meta name="theme-color"> in step with the app's chosen theme, not just
 * the OS setting, so browser chrome (status bar, toolbars) matches the page.
 */
export function ThemeColorSync() {
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    if (resolvedTheme !== "light" && resolvedTheme !== "dark") return;
    const color = COLORS[resolvedTheme];
    const metas = document.querySelectorAll<HTMLMetaElement>(
      'meta[name="theme-color"]',
    );
    metas.forEach((meta) => {
      meta.removeAttribute("media");
      meta.content = color;
    });
  }, [resolvedTheme]);

  return null;
}
