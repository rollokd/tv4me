import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";

const THRESHOLD = 8; // px of travel before we react, so small jitters don't flicker
const TOP_ZONE = 64; // always shown near the top of the page

/**
 * True while the user is scrolling down the page, false when they scroll up,
 * reach the top or bottom, or navigate. Mirrors how Safari's own toolbar hides.
 *
 * Also sets data-tabbar="hidden" on <html> so other fixed UI can follow it.
 */
export function useHideOnScroll() {
  const [hidden, setHidden] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  // A new page always starts with the bar visible.
  useEffect(() => setHidden(false), [pathname]);

  useEffect(() => {
    let lastY = window.scrollY;
    let frame = 0;

    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const atBottom =
        y + window.innerHeight >= document.documentElement.scrollHeight - 2;
      if (y < TOP_ZONE || atBottom) {
        setHidden(false);
      } else if (y - lastY > THRESHOLD) {
        setHidden(true);
      } else if (lastY - y > THRESHOLD) {
        setHidden(false);
      } else {
        return; // not far enough yet; keep measuring from the same point
      }
      lastY = y;
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (hidden) root.dataset.tabbar = "hidden";
    else delete root.dataset.tabbar;
    return () => {
      delete root.dataset.tabbar;
    };
  }, [hidden]);

  return hidden;
}
