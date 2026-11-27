"use client";

// src/react/hooks/useNow.ts
import { useEffect, useState } from "react";
function useNow(intervalMs = 1e3, active = true) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs, active]);
  return now;
}
function formatCountdown(ms) {
  const total = Math.max(0, Math.ceil(ms / 1e3));
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export {
  useNow,
  formatCountdown
};
