"use client";

// src/react/central/tabs/useLocalTabs.ts
import { useCallback, useState } from "react";
function useLocalTabs(fallback, hasChanges, discard) {
  const [tab, setTab] = useState(fallback);
  const [pendingTab, setPendingTab] = useState(null);
  const requestTab = useCallback(
    (next) => {
      if (next === tab) return;
      if (hasChanges) setPendingTab(next);
      else setTab(next);
    },
    [hasChanges, tab]
  );
  const confirmDiscard = useCallback(() => {
    if (!pendingTab) return;
    discard();
    setTab(pendingTab);
    setPendingTab(null);
  }, [discard, pendingTab]);
  return { tab, requestTab, pendingTab, confirmDiscard, cancelDiscard: () => setPendingTab(null) };
}

export {
  useLocalTabs
};
