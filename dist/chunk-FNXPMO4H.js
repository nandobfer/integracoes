"use client";

// src/react/hooks/useMaximizedFrame.ts
import { useEffect, useLayoutEffect } from "react";
import { animate } from "framer-motion";
var DASHBOARD_CONTENT_SELECTOR = "[data-dashboard-content]";
var MAXIMIZE_ENTER = { duration: 0.22, ease: "easeOut" };
var MAXIMIZE_EXIT = { duration: 0.16, ease: "easeIn" };
var GEOMETRY_PROPS = ["position", "top", "left", "width", "height", "max-width", "max-height", "translate", "transform", "z-index", "margin"];
var MAXIMIZED_Z_INDEX = 10;
var APP_HEADER_SELECTOR = "[data-app-header]";
function dashboardContentRect(doc = document) {
  const main = doc.querySelector(DASHBOARD_CONTENT_SELECTOR);
  if (main) {
    const r = main.getBoundingClientRect();
    const header = doc.querySelector(APP_HEADER_SELECTOR)?.getBoundingClientRect();
    const top = header && header.bottom > r.top ? Math.min(header.bottom, r.top + r.height) : r.top;
    return { top, left: r.left, width: r.width, height: r.top + r.height - top };
  }
  const view = doc.defaultView;
  return { top: 0, left: 0, width: view?.innerWidth ?? 0, height: view?.innerHeight ?? 0 };
}
function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
}
var MAXIMIZED_ATTR = "data-maximized";
function clearFrame(el) {
  for (const prop of GEOMETRY_PROPS) el.style.removeProperty(prop);
  void el.getBoundingClientRect();
  el.style.removeProperty("transition");
  el.removeAttribute(MAXIMIZED_ATTR);
}
function applyFrame(el, rect) {
  el.setAttribute(MAXIMIZED_ATTR, "");
  el.style.setProperty("transition", "none");
  el.style.setProperty("position", "fixed");
  el.style.setProperty("translate", "none");
  el.style.setProperty("transform", "none");
  el.style.setProperty("margin", "0");
  el.style.setProperty("max-width", "none");
  el.style.setProperty("max-height", "none");
  el.style.setProperty("z-index", String(MAXIMIZED_Z_INDEX));
  el.style.setProperty("top", "0px");
  el.style.setProperty("left", "0px");
  el.style.setProperty("width", `${rect.width}px`);
  el.style.setProperty("height", `${rect.height}px`);
  const origin = el.getBoundingClientRect();
  el.style.setProperty("top", `${rect.top - origin.top}px`);
  el.style.setProperty("left", `${rect.left - origin.left}px`);
}
function useMaximizedFrame(frameRef, maximized) {
  useLayoutEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    if (!maximized && !el.hasAttribute(MAXIMIZED_ATTR)) return;
    const reduced = prefersReducedMotion();
    let cancelled = false;
    if (maximized) {
      applyFrame(el, dashboardContentRect(el.ownerDocument));
      if (!reduced) {
        const controls = animate(el, { opacity: [0, 1], scale: [0.97, 1] }, MAXIMIZE_ENTER);
        return () => {
          cancelled = true;
          controls.stop();
        };
      }
      return;
    }
    if (reduced) {
      clearFrame(el);
      return;
    }
    const exit = animate(el, { opacity: [1, 0], scale: [1, 0.97] }, MAXIMIZE_EXIT);
    let enter = null;
    void exit.then(() => {
      if (cancelled) return;
      clearFrame(el);
      enter = animate(el, { opacity: [0, 1], scale: [0.98, 1] }, MAXIMIZE_ENTER);
    });
    return () => {
      cancelled = true;
      exit.stop();
      enter?.stop();
    };
  }, [frameRef, maximized]);
  useEffect(() => {
    const el = frameRef.current;
    if (!maximized || !el) return;
    const reposition = () => applyFrame(el, dashboardContentRect(el.ownerDocument));
    const main = el.ownerDocument.querySelector(DASHBOARD_CONTENT_SELECTOR);
    const observer = typeof ResizeObserver !== "undefined" && main ? new ResizeObserver(reposition) : null;
    if (main) observer?.observe(main);
    window.addEventListener("resize", reposition);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", reposition);
    };
  }, [frameRef, maximized]);
  useEffect(() => {
    const el = frameRef.current;
    return () => {
      if (el) {
        clearFrame(el);
        el.style.removeProperty("opacity");
        el.style.removeProperty("scale");
      }
    };
  }, [frameRef]);
}

export {
  DASHBOARD_CONTENT_SELECTOR,
  MAXIMIZE_ENTER,
  MAXIMIZE_EXIT,
  MAXIMIZED_Z_INDEX,
  APP_HEADER_SELECTOR,
  dashboardContentRect,
  MAXIMIZED_ATTR,
  applyFrame,
  useMaximizedFrame
};
