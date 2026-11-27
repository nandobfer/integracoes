"use client";

// src/react/central/tabs/useIntegrationTab.ts
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
var TAB_PARAM = "aba";
var TAB_CHANGE_EVENT = "integration-tab-change";
var SECTION_PARAM = "secao";
function parseTab(search, tabs, fallback, param = TAB_PARAM, aliases) {
  const value = new URLSearchParams(search).get(param);
  if (value && tabs.includes(value)) return value;
  const alias = value ? aliases?.[value] : void 0;
  return alias ? alias.tab : fallback;
}
function canonicalAliasUrl(location, aliases, fallback, param = TAB_PARAM) {
  const params = new URLSearchParams(location.search);
  const value = params.get(param);
  const alias = value ? aliases[value] : void 0;
  if (!alias) return null;
  if (alias.tab === fallback) params.delete(param);
  else params.set(param, alias.tab);
  if (alias.section) params.set(SECTION_PARAM, alias.section);
  const search = params.toString();
  return `${location.pathname}${search ? `?${search}` : ""}${location.hash}`;
}
function urlWithTab(location, tab, fallback, param = TAB_PARAM) {
  const params = new URLSearchParams(location.search);
  if (tab === fallback) params.delete(param);
  else params.set(param, tab);
  const search = params.toString();
  return `${location.pathname}${search ? `?${search}` : ""}${location.hash}`;
}
function subscribe(onChange) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(TAB_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(TAB_CHANGE_EVENT, onChange);
  };
}
var getSnapshot = () => window.location.search;
var getServerSnapshot = () => "";
function useIntegrationTab(tabs, fallback, hasChanges, discard, param = TAB_PARAM, aliases) {
  const search = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const tab = parseTab(search, tabs, fallback, param, aliases);
  useEffect(() => {
    if (!aliases) return;
    const next = canonicalAliasUrl(window.location, aliases, fallback, param);
    if (!next) return;
    window.history.replaceState(window.history.state, "", next);
    window.dispatchEvent(new Event(TAB_CHANGE_EVENT));
  }, [aliases, fallback, param, search]);
  const [pendingTab, setPendingTab] = useState(null);
  const go = useCallback(
    (next) => {
      const url = new URL(urlWithTab(window.location, next, fallback, param), window.location.origin);
      if (param !== SECTION_PARAM) url.searchParams.delete(SECTION_PARAM);
      window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
      window.dispatchEvent(new Event(TAB_CHANGE_EVENT));
    },
    [fallback, param]
  );
  const requestTab = useCallback(
    (next) => {
      if (next === tab) return;
      if (hasChanges) setPendingTab(next);
      else go(next);
    },
    [go, hasChanges, tab]
  );
  const confirmDiscard = useCallback(() => {
    if (!pendingTab) return;
    discard();
    go(pendingTab);
    setPendingTab(null);
  }, [discard, go, pendingTab]);
  return { tab, requestTab, pendingTab, confirmDiscard, cancelDiscard: () => setPendingTab(null) };
}

export {
  TAB_PARAM,
  SECTION_PARAM,
  parseTab,
  canonicalAliasUrl,
  urlWithTab,
  useIntegrationTab
};
