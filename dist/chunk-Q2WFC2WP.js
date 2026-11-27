"use client";
import {
  useMaximizedFrame
} from "./chunk-FNXPMO4H.js";
import {
  isSearchEscape
} from "./chunk-S32ALEK4.js";

// src/react/central/detail/useLogsMaximized.ts
import { useEffect, useRef, useState } from "react";
function useLogsMaximized(active) {
  const logsCardRef = useRef(null);
  const [logsMaximized, setLogsMaximized] = useState(false);
  if (!active && logsMaximized) setLogsMaximized(false);
  useMaximizedFrame(logsCardRef, logsMaximized && active);
  useEffect(() => {
    if (!logsMaximized) return;
    const onKeyDown = (event) => {
      if (event.key !== "Escape" || event.defaultPrevented || isSearchEscape(event)) return;
      setLogsMaximized(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [logsMaximized]);
  return { logsCardRef, logsMaximized, setLogsMaximized };
}

export {
  useLogsMaximized
};
