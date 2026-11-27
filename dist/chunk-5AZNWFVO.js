"use client";
import {
  clientRuntime
} from "./chunk-SYDHJBPP.js";

// src/react/hooks/useDebugLogStream.ts
import { useCallback, useEffect, useRef, useState } from "react";
function lineKey(line) {
  return `${line.ts}|${line.instance ?? ""}|${line.level}|${line.message}`;
}
function useDebugLogStream(source, options) {
  const { enabled } = options;
  const onLinesRef = useRef(options.onLines);
  const sourceRef = useRef(source);
  useEffect(() => {
    onLinesRef.current = options.onLines;
    sourceRef.current = source;
  });
  const seen = useRef(/* @__PURE__ */ new Set());
  const lastTs = useRef(void 0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const channel = source.realtime?.channel ?? null;
  const event = source.realtime?.event ?? null;
  const mode = channel ? "realtime" : "manual";
  const accept = useCallback((lines, reset) => {
    if (reset) seen.current.clear();
    const fresh = lines.filter((line) => {
      const key = lineKey(line);
      if (seen.current.has(key)) return false;
      seen.current.add(key);
      return true;
    });
    for (const line of fresh) if (!lastTs.current || line.ts > lastTs.current) lastTs.current = line.ts;
    if (fresh.length > 0 || reset) onLinesRef.current(fresh, reset);
  }, []);
  const refresh = useCallback(
    async (reset = false) => {
      setLoading(true);
      setError(null);
      try {
        const lines = await sourceRef.current.fetch(reset || !lastTs.current ? { limit: 500 } : { after: lastTs.current, limit: 1e3 });
        if (reset) lastTs.current = void 0;
        accept(lines, reset);
      } catch {
        setError("N\xE3o foi poss\xEDvel carregar os logs");
      } finally {
        setLoading(false);
      }
    },
    [accept]
  );
  useEffect(() => {
    if (!enabled) return;
    const initial = setTimeout(() => void refresh(true), 0);
    if (!channel || !event) return () => clearTimeout(initial);
    const subscription = clientRuntime().realtime.acquire(channel);
    const handler = (payload) => {
      const filter = sourceRef.current.accept;
      accept((payload.entries ?? []).filter((line) => !filter || filter(line)), false);
    };
    subscription.bind(event, handler);
    return () => {
      clearTimeout(initial);
      subscription.unbind(event, handler);
      clientRuntime().realtime.release(channel);
    };
  }, [accept, enabled, channel, event, refresh, source.key]);
  return { mode, loading, error, refresh: () => refresh(false), reload: () => refresh(true) };
}

export {
  useDebugLogStream
};
