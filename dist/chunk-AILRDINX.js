"use client";

// src/react/hooks/usePageVirtualizer.ts
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
var APP_SCROLL_CONTAINER_ID = "main-content";
function getAppScrollContainer() {
  return typeof document === "undefined" ? null : document.getElementById(APP_SCROLL_CONTAINER_ID);
}
var useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
function usePageVirtualizer({ count, estimateSize, overscan = 10, initialHeight = 800 }) {
  const anchorRef = useRef(null);
  const [scrollElement, setScrollElement] = useState(null);
  const [scrollMargin, setScrollMargin] = useState(0);
  const [stuck, setStuck] = useState(false);
  const measure = useCallback(() => {
    const anchor = anchorRef.current;
    const container = getAppScrollContainer();
    if (!anchor || !container) return;
    const offset = anchor.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop;
    setScrollMargin((current) => Math.abs(current - offset) < 1 ? current : offset);
    setStuck(container.scrollTop > offset);
  }, []);
  useIsomorphicLayoutEffect(() => {
    const container = getAppScrollContainer();
    setScrollElement(container);
    measure();
    if (!container) return;
    container.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    const page = container.firstElementChild;
    if (observer && page) observer.observe(page);
    return () => {
      container.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, [measure]);
  const virtualizer = useVirtualizer({
    count,
    getScrollElement: () => scrollElement,
    estimateSize: () => estimateSize,
    overscan,
    scrollMargin,
    initialRect: { width: 0, height: initialHeight }
  });
  const items = virtualizer.getVirtualItems();
  const padTop = Math.max(0, (items[0]?.start ?? scrollMargin) - scrollMargin);
  const padBottom = Math.max(0, virtualizer.getTotalSize() - ((items.at(-1)?.end ?? scrollMargin) - scrollMargin));
  return { anchorRef, virtualizer, items, padTop, padBottom, stuck };
}

export {
  APP_SCROLL_CONTAINER_ID,
  getAppScrollContainer,
  usePageVirtualizer
};
