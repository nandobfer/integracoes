"use client";

// src/react/hooks/useScrollViewportHeight.ts
import { useEffect, useState } from "react";
function findScrollParent(element) {
  let node = element?.parentElement ?? null;
  while (node) {
    const { overflowY } = getComputedStyle(node);
    if (overflowY === "auto" || overflowY === "scroll") return node;
    node = node.parentElement;
  }
  return null;
}
function visibleContentHeight(container) {
  const style = getComputedStyle(container);
  const padding = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
  return Math.max(0, container.clientHeight - padding);
}
function useScrollViewportHeight(ref, enabled = true) {
  const [height, setHeight] = useState();
  useEffect(() => {
    if (!enabled) return;
    const container = findScrollParent(ref.current);
    if (!container) return;
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => setHeight(visibleContentHeight(container)));
    observer.observe(container);
    return () => observer.disconnect();
  }, [ref, enabled]);
  return enabled ? height : void 0;
}
function useFillViewportHeight(ref, enabled = true, minHeight = 320) {
  const [height, setHeight] = useState();
  useEffect(() => {
    if (!enabled) return;
    const element = ref.current;
    const container = findScrollParent(element);
    if (!element || !container || typeof ResizeObserver === "undefined") return;
    const compute = () => {
      const paddingTop = parseFloat(getComputedStyle(container).paddingTop) || 0;
      const offset = element.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop - paddingTop;
      setHeight(Math.max(minHeight, Math.round(visibleContentHeight(container) - offset)));
    };
    const observer = new ResizeObserver(compute);
    observer.observe(container);
    const page = container.firstElementChild;
    if (page) observer.observe(page);
    compute();
    window.addEventListener("resize", compute);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", compute);
    };
  }, [ref, enabled, minHeight]);
  return enabled ? height : void 0;
}

export {
  findScrollParent,
  visibleContentHeight,
  useScrollViewportHeight,
  useFillViewportHeight
};
