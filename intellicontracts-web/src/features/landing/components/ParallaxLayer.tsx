"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

interface ParallaxLayerProps {
  readonly speed?: number;
  readonly maxOffset?: number;
  readonly className?: string;
  readonly children: ReactNode;
}

export function ParallaxLayer({
  speed = 0.05,
  maxOffset = 28,
  className = "",
  children,
}: ParallaxLayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) {
      return;
    }

    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const reducedMotionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );

    let rafId = 0;
    let isInView = false;

    const resetTransform = () => {
      element.style.transform = "";
      element.style.willChange = "";
    };

    const updatePosition = () => {
      rafId = 0;
      if (!isInView || !desktopQuery.matches || reducedMotionQuery.matches) {
        resetTransform();
        return;
      }

      const rect = element.getBoundingClientRect();
      const viewportCenter = window.innerHeight / 2;
      const elementCenter = rect.top + rect.height / 2;
      const distanceFromCenter = elementCenter - viewportCenter;
      const rawOffset = distanceFromCenter * speed;
      const clampedOffset = Math.max(
        -maxOffset,
        Math.min(maxOffset, rawOffset),
      );

      element.style.willChange = "transform";
      element.style.transform = `translate3d(0, ${clampedOffset.toFixed(1)}px, 0)`;
    };

    const scheduleUpdate = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(updatePosition);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isInView = Boolean(entry?.isIntersecting);
        if (isInView) {
          scheduleUpdate();
        } else {
          element.style.willChange = "";
        }
      },
      { rootMargin: "120px 0px" },
    );

    observer.observe(element);

    const handleMediaChange = () => {
      if (!desktopQuery.matches || reducedMotionQuery.matches) {
        resetTransform();
      } else if (isInView) {
        scheduleUpdate();
      }
    };

    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    desktopQuery.addEventListener("change", handleMediaChange);
    reducedMotionQuery.addEventListener("change", handleMediaChange);

    return () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
      observer.disconnect();
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      desktopQuery.removeEventListener("change", handleMediaChange);
      reducedMotionQuery.removeEventListener("change", handleMediaChange);
      resetTransform();
    };
  }, [speed, maxOffset]);

  return (
    <div ref={containerRef} className={className}>
      {children}
    </div>
  );
}
