"use client";
import {
  useIntegrationDebugLogs
} from "./chunk-CNPRHQBG.js";
import {
  DebugLogConsole,
  useDebugTerminal
} from "./chunk-P37GCA2Z.js";
import {
  useIntegrationTestStream
} from "./chunk-V74DSAHH.js";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "./chunk-MROGUQF5.js";
import {
  useIntegrationName
} from "./chunk-G3VHPUDQ.js";
import {
  Button
} from "./chunk-W7QMT3AH.js";

// src/react/central/IntegrationDebugConsole.tsx
import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { PlugZap } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
var TEST_REFRESH_DELAY_MS = 800;
function IntegrationDebugConsole({ integrationId, title, description, actions, className, consoleClassName, maximized = false, onMaximizedChange, scope, onTest }) {
  const name = useIntegrationName(integrationId);
  const terminal = useDebugTerminal(name);
  const logs = useIntegrationDebugLogs(integrationId, { enabled: true, onLines: terminal.onLines, scope });
  const refreshRef = useRef(logs.refresh);
  useEffect(() => {
    refreshRef.current = logs.refresh;
  });
  const refreshTimer = useRef(null);
  useEffect(() => () => {
    if (refreshTimer.current) clearTimeout(refreshTimer.current);
  }, []);
  const ignoreStreamEvent = useCallback(() => {
  }, []);
  const { state: testState, start: startTest } = useIntegrationTestStream(integrationId, ignoreStreamEvent);
  const [customTesting, setCustomTesting] = useState(false);
  const testing = testState === "running" || customTesting;
  const runTest = useCallback(async () => {
    if (onTest) {
      setCustomTesting(true);
      await onTest().catch(() => void 0);
      setCustomTesting(false);
    } else {
      await startTest();
    }
    if (refreshTimer.current) clearTimeout(refreshTimer.current);
    refreshTimer.current = setTimeout(() => void refreshRef.current(), TEST_REFRESH_DELAY_MS);
  }, [onTest, startTest]);
  return /* @__PURE__ */ jsx(
    DebugLogConsole,
    {
      terminal,
      logs,
      title,
      description,
      actions,
      className,
      consoleClassName,
      maximized,
      onMaximizedChange,
      extraActions: /* @__PURE__ */ jsx(TooltipProvider, { children: /* @__PURE__ */ jsxs(Tooltip, { children: [
        /* @__PURE__ */ jsx(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsx(Button, { type: "button", variant: "ghost", size: "icon", className: "h-8 w-8", onClick: () => void runTest(), disabled: testing, "aria-label": "Testar conex\xE3o", children: /* @__PURE__ */ jsx(motion.span, { className: "flex", animate: testing ? { rotate: 360 } : { rotate: 0 }, transition: testing ? { repeat: Infinity, duration: 1, ease: "linear" } : { duration: 0.2 }, children: /* @__PURE__ */ jsx(PlugZap, { className: "h-4 w-4" }) }) }) }),
        /* @__PURE__ */ jsx(TooltipContent, { children: testing ? "Testando conex\xE3o..." : "Testar conex\xE3o" })
      ] }) })
    }
  );
}

export {
  TEST_REFRESH_DELAY_MS,
  IntegrationDebugConsole
};
