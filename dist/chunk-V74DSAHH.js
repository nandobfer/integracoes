"use client";
import {
  INTEGRATIONS_QUERY_KEY,
  applyIntegrationHealth
} from "./chunk-G3VHPUDQ.js";
import {
  apiUrl
} from "./chunk-SYDHJBPP.js";

// src/react/hooks/useIntegrationTestStream.ts
import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
function parseNdjsonChunk(buffer) {
  const lines = buffer.split("\n");
  const rest = lines.pop() ?? "";
  const events = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      events.push(JSON.parse(trimmed));
    } catch {
    }
  }
  return { events, rest };
}
function useIntegrationTestStream(id, onEvent) {
  const [state, setState] = useState("idle");
  const controllerRef = useRef(null);
  const onEventRef = useRef(onEvent);
  useEffect(() => {
    onEventRef.current = onEvent;
  });
  const queryClient = useQueryClient();
  const start = useCallback(async () => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setState("running");
    applyIntegrationHealth(queryClient, id, { checking: true });
    let final = "error";
    try {
      const res = await fetch(apiUrl(`/integrations/${id}/test`), { method: "POST", signal: controller.signal });
      if (!res.ok || !res.body) {
        const body = await res.json().catch(() => ({}));
        onEventRef.current({
          type: "result",
          ok: false,
          latencyMs: 0,
          message: body.error ?? `N\xE3o foi poss\xEDvel iniciar o teste (HTTP ${res.status})`,
          ts: (/* @__PURE__ */ new Date()).toISOString()
        });
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (; ; ) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parsed = parseNdjsonChunk(buffer);
        buffer = parsed.rest;
        for (const event of parsed.events) {
          if (event.type === "result") {
            final = event.ok ? "ok" : "error";
            applyIntegrationHealth(queryClient, id, {
              status: event.ok ? "ok" : "error",
              latencyMs: event.latencyMs,
              message: event.message,
              checkedAt: event.ts,
              source: "manual",
              checking: false
            });
          }
          onEventRef.current(event);
        }
      }
    } catch (error) {
      if (error.name === "AbortError") {
        final = "idle";
        return;
      }
      onEventRef.current({
        type: "result",
        ok: false,
        latencyMs: 0,
        message: "Conex\xE3o com o servidor interrompida durante o teste",
        ts: (/* @__PURE__ */ new Date()).toISOString()
      });
    } finally {
      if (controllerRef.current === controller) {
        setState(final);
        controllerRef.current = null;
      }
      applyIntegrationHealth(queryClient, id, { checking: false });
      void queryClient.invalidateQueries({ queryKey: [INTEGRATIONS_QUERY_KEY] });
    }
  }, [id, queryClient]);
  const cancel = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    setState("idle");
  }, []);
  return { state, start, cancel };
}

export {
  parseNdjsonChunk,
  useIntegrationTestStream
};
