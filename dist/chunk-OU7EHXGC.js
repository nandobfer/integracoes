"use client";

// src/react/hooks/useMediaQuery.ts
import { useCallback, useSyncExternalStore } from "react";
function useMediaQuery(query) {
  const subscribe = useCallback(
    (onChange) => {
      if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {
      };
      const list = window.matchMedia(query);
      if (typeof list.addEventListener === "function") list.addEventListener("change", onChange);
      else list.addListener?.(onChange);
      return () => {
        if (typeof list.removeEventListener === "function") list.removeEventListener("change", onChange);
        else list.removeListener?.(onChange);
      };
    },
    [query]
  );
  const getSnapshot = useCallback(
    () => typeof window === "undefined" || typeof window.matchMedia !== "function" ? false : window.matchMedia(query).matches,
    [query]
  );
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
var MOBILE_MEDIA_QUERY = "(max-width: 767px)";
function useIsMobile() {
  return useMediaQuery(MOBILE_MEDIA_QUERY);
}

export {
  useMediaQuery,
  MOBILE_MEDIA_QUERY,
  useIsMobile
};
