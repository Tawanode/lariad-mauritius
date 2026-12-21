"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Lenis from "lenis";
import { usePathname } from "next/navigation";

/**
 * Offset applied when scrolling to anchor targets so the sticky header
 * does not cover the target heading.
 */
const STICKY_HEADER_OFFSET = 80;

interface LenisProviderProps {
  children: ReactNode;
}

const LenisContext = createContext<Lenis | null>(null);

/**
 * Global, single-instance Lenis smooth-scroll provider.
 *
 * Mounted exclusively in the public website layout so one Lenis instance
 * survives client-side navigations between public pages. It is intentionally
 * not mounted in the root layout so the admin dashboard is unaffected.
 */
export function LenisProvider({ children }: LenisProviderProps) {
  const [lenis, setLenis] = useState<Lenis | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const instance = new Lenis({
      lerp: 0.11,
      smoothWheel: !prefersReducedMotion,
      syncTouch: false, // preserve native mobile touch scrolling
      touchMultiplier: !prefersReducedMotion ? 1 : 0,
      wheelMultiplier: !prefersReducedMotion ? 1 : 0,
      orientation: "vertical",
      gestureOrientation: "vertical",
      infinite: false,
      autoRaf: true, // single RAF loop that also emits Lenis scroll events
      autoResize: true,
    });

    lenisRef.current = instance;

    // Defer the state update to the next frame so setState is not executed
    // synchronously during the effect (avoids cascading renders).
    const frame = requestAnimationFrame(() => setLenis(instance));

    return () => {
      cancelAnimationFrame(frame);
      instance.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Synchronise scroll position on client-side navigations. Kills any
  // residual momentum from the previous page, then seeds Lenis with the
  // browser-restored position (back/forward) or the top (new page).
  const pathname = usePathname();
  useEffect(() => {
    const instance = lenisRef.current;
    if (!instance) return;

    instance.stop();
    instance.scrollTo(window.scrollY, { immediate: true });
    instance.start();
  }, [pathname]);

  // Same-page anchor links scroll smoothly through Lenis instead of jumping.
  useEffect(() => {
    const instance = lenisRef.current;
    if (!instance) return;

    const handleClick = (e: MouseEvent) => {
      const link = (e.target as HTMLElement).closest(
        "a[href*='#']"
      ) as HTMLAnchorElement | null;
      if (!link) return;

      const href = link.getAttribute("href");
      if (!href) return;

      const hash = href.split("#")[1];
      if (!hash) return;

      // Only handle anchors on the current page; cross-page anchors are
      // left to Next.js and handled by the hash effect after navigation.
      const [path] = href.split("#");
      if (path !== "" && path !== window.location.pathname) return;

      const target =
        document.getElementById(hash) ||
        document.querySelector(`a[name="${hash}"]`);
      if (!target) return;

      e.preventDefault();
      instance.scrollTo(target, { offset: -STICKY_HEADER_OFFSET });
    };

    document.addEventListener("click", handleClick, { capture: true });
    return () => {
      document.removeEventListener("click", handleClick, { capture: true });
    };
  }, [lenis]);

  // Scroll to a hash present in the initial URL (e.g. after a hard refresh
  // or a cross-page anchor navigation).
  useEffect(() => {
    const instance = lenisRef.current;
    if (!instance) return;

    const hash = window.location.hash.slice(1);
    if (!hash) return;

    const target =
      document.getElementById(hash) || document.querySelector(`a[name="${hash}"]`);
    if (!target) return;

    instance.scrollTo(target, { offset: -STICKY_HEADER_OFFSET });
  }, [lenis]);

  return <LenisContext.Provider value={lenis}>{children}</LenisContext.Provider>;
}

export function useLenis(): Lenis | null {
  return useContext(LenisContext);
}
