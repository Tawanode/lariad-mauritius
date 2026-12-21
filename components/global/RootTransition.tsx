"use client";

import { useState, type AnimationEvent, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import styles from "./RootTransition.module.css";

type TransitionPhase = "idle" | "a" | "b";

/**
 * Incoming-page reveal transition for the public website layout.
 *
 * Renders the single semantic <main> landmark and triggers a subtle 250ms
 * opacity (0 -> 1) and upward reveal (translateY(10px) -> translateY(0))
 * when the client-side pathname changes via Next.js App Router navigation.
 *
 * Design notes:
 * - This is an incoming-page reveal, not an outgoing/incoming crossfade.
 * - Initial server-rendered content starts in the "idle" phase so it is
 *   immediately visible without waiting for hydration.
 * - Alternates between two identical static CSS Module keyframes so rapid
 *   navigations restart the animation without forced reflows or remounting.
 * - Uses no animation-fill-mode persistence, keeping transform: none and
 *   opacity: 1 once complete so fixed/sticky descendants are unaffected.
 * - Respects prefers-reduced-motion: reduce in the CSS Module.
 */
export function RootTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [transition, setTransition] = useState<{
    pathname: string;
    phase: TransitionPhase;
  }>({ pathname, phase: "idle" });

  if (transition.pathname !== pathname) {
    setTransition({
      pathname,
      phase: transition.phase === "a" ? "b" : "a",
    });
  }

  const handleAnimationEnd = (event: AnimationEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget) return;
    if (transition.phase === "idle") return;

    setTransition((current) =>
      current.pathname === pathname && current.phase === transition.phase
        ? { pathname: current.pathname, phase: "idle" }
        : current
    );
  };

  const transitionClassName =
    transition.phase === "a"
      ? styles.enterA
      : transition.phase === "b"
        ? styles.enterB
        : undefined;

  return (
    <main
      className={
        transitionClassName
          ? `min-h-screen flex-grow flex flex-col ${transitionClassName}`
          : "min-h-screen flex-grow flex flex-col"
      }
      onAnimationEnd={handleAnimationEnd}
    >
      {children}
    </main>
  );
}
