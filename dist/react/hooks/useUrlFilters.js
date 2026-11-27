"use client";
import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
const URL_FILTERS_CHANGE_EVENT = "opex:url-filters-change";
function allowedValue(value, allowed) {
    return !allowed || allowed.includes(value);
}
export const urlFilterCodecs = {
    string(allowed) {
        return {
            parse: (raw, fallback) => (raw !== null && allowedValue(raw, allowed) ? raw : fallback),
            serialize: (value) => value,
        };
    },
    strings(allowed) {
        return {
            parse: (raw, fallback) => {
                if (raw === null)
                    return fallback;
                if (!raw)
                    return [];
                return raw
                    .split(",")
                    .map((value) => value.trim())
                    .filter((value) => Boolean(value) && allowedValue(value, allowed));
            },
            serialize: (value) => value.join(","),
        };
    },
    /** Liga/desliga: só `true` vai para a URL; ausente ou outro valor é o padrão. */
    boolean() {
        return {
            parse: (raw, fallback) => (raw === null ? fallback : raw === "true"),
            serialize: (value) => (value ? "true" : ""),
        };
    },
    booleans() {
        return {
            parse: (raw, fallback) => {
                if (raw === null)
                    return fallback;
                if (!raw)
                    return [];
                return raw
                    .split(",")
                    .map((value) => value.trim())
                    .filter((value) => value === "true" || value === "false")
                    .map((value) => value === "true");
            },
            serialize: (value) => value.map(String).join(","),
        };
    },
};
function subscribe(onStoreChange) {
    window.addEventListener("popstate", onStoreChange);
    window.addEventListener(URL_FILTERS_CHANGE_EVENT, onStoreChange);
    return () => {
        window.removeEventListener("popstate", onStoreChange);
        window.removeEventListener(URL_FILTERS_CHANGE_EVENT, onStoreChange);
    };
}
function getSnapshot() {
    return window.location.search;
}
function getServerSnapshot() {
    return "";
}
function valuesEqual(left, right) {
    if (Array.isArray(left) && Array.isArray(right)) {
        return left.length === right.length && left.every((value, index) => value === right[index]);
    }
    return left === right;
}
export function parseUrlFilters(search, defaults, schema) {
    const params = new URLSearchParams(search);
    const parsed = { ...defaults };
    for (const key of Object.keys(schema)) {
        parsed[key] = schema[key].parse(params.get(String(key)), defaults[key]);
    }
    return parsed;
}
export function serializeUrlFilters(search, values, defaults, schema) {
    const params = new URLSearchParams(search);
    for (const key of Object.keys(schema)) {
        const param = String(key);
        params.delete(param);
        if (!valuesEqual(values[key], defaults[key])) {
            params.set(param, schema[key].serialize(values[key]));
        }
    }
    return params.toString();
}
export function serializeAllUrlFilters(values, schema) {
    const params = new URLSearchParams();
    for (const key of Object.keys(schema)) {
        params.set(String(key), schema[key].serialize(values[key]));
    }
    return params.toString();
}
export function useUrlFilters(defaults, schema, getFallback, navigationSearch) {
    const browserSearch = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
    const normalizedNavigationSearch = useMemo(() => {
        if (navigationSearch === undefined)
            return undefined;
        const serialized = navigationSearch.startsWith("?")
            ? navigationSearch.slice(1)
            : navigationSearch;
        return serialized ? `?${serialized}` : "";
    }, [navigationSearch]);
    const [optimisticSearch, setOptimisticSearch] = useState(null);
    // O fallback (ex.: preferência salva) vale só até a primeira interação.
    const [canUseFallback, setCanUseFallback] = useState(true);
    // Navegação nova descarta a busca otimista (ajuste de estado durante o render, padrão React).
    const [lastNavigationSearch, setLastNavigationSearch] = useState(normalizedNavigationSearch);
    if (lastNavigationSearch !== normalizedNavigationSearch) {
        setLastNavigationSearch(normalizedNavigationSearch);
        setOptimisticSearch(null);
    }
    const search = normalizedNavigationSearch === undefined
        ? browserSearch
        : optimisticSearch ?? normalizedNavigationSearch;
    const parseCurrent = useCallback((currentSearch) => {
        const params = new URLSearchParams(currentSearch);
        const hasExplicitValue = Object.keys(schema)
            .some((key) => params.has(String(key)));
        const base = hasExplicitValue || !canUseFallback
            ? defaults
            : getFallback?.() ?? defaults;
        return parseUrlFilters(currentSearch, base, schema);
    }, [canUseFallback, defaults, getFallback, schema]);
    const values = useMemo(() => parseCurrent(search), [parseCurrent, search]);
    const setValues = useCallback((next) => {
        const current = parseCurrent(search);
        const resolved = typeof next === "function"
            ? next(current)
            : next;
        setCanUseFallback(false);
        const nextSearch = serializeUrlFilters(search, resolved, defaults, schema);
        const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`;
        if (normalizedNavigationSearch !== undefined) {
            setOptimisticSearch(nextSearch ? `?${nextSearch}` : "");
        }
        window.history.replaceState(window.history.state, "", nextUrl);
        window.dispatchEvent(new Event(URL_FILTERS_CHANGE_EVENT));
    }, [defaults, normalizedNavigationSearch, parseCurrent, schema, search]);
    const reset = useCallback(() => setValues(defaults), [defaults, setValues]);
    return [values, setValues, reset];
}
