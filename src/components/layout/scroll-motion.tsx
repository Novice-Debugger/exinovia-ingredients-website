"use client";

import { useEffect } from "react";

const SELECTOR = ".motion-rise, .motion-stagger";

/**
 * Plays the scroll motion (see "Scroll motion" in globals.css). Marks each block data-inview while
 * it is on screen and clears it when it leaves, noting which edge it left by, so it comes back
 * from that side: up from below when scrolling down, down from above when scrolling back up.
 * Does nothing unless the root layout's inline script switched motion on.
 */
export function ScrollMotion() {
  useEffect(() => {
    const root = document.documentElement;
    if (!root.hasAttribute("data-motion") || !("IntersectionObserver" in window)) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting, boundingClientRect } of entries) {
          if (isIntersecting) {
            target.setAttribute("data-inview", "");
            target.removeAttribute("data-from");
          } else {
            target.removeAttribute("data-inview");
            if (boundingClientRect.top < 0) target.setAttribute("data-from", "top");
            else target.removeAttribute("data-from");
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );

    const seen = new WeakSet<Element>();
    const scan = () => {
      for (const el of document.querySelectorAll(SELECTOR)) {
        if (!seen.has(el)) {
          seen.add(el);
          io.observe(el);
        }
      }
    };
    scan();
    root.setAttribute("data-motion-ready", "");

    // New pages and streamed content bring new blocks.
    let queued = false;
    const mo = new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        scan();
      });
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);

  return null;
}
