"use client";
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from "./chunk-BN34FRRG.js";
import {
  Input
} from "./chunk-HS5OVUCC.js";
import {
  cn
} from "./chunk-EO3XVD6N.js";

// src/react/ui/search-picker.tsx
import { useId, useMemo, useState } from "react";
import Fuse from "fuse.js";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2, Search } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
var MAX_VISIBLE = 100;
function pinItemsFirst(items, isPinned) {
  const pinned = [];
  const rest = [];
  for (const item of items) (isPinned(item) ? pinned : rest).push(item);
  return [...pinned, ...rest];
}
function withAncestors(ordered, found, getKey, getParentKey) {
  const byKey = new Map(ordered.map((item) => [getKey(item), item]));
  const keep = /* @__PURE__ */ new Set();
  for (const item of found) {
    let key = getKey(item);
    while (key && !keep.has(key)) {
      keep.add(key);
      const node = byKey.get(key);
      key = node ? getParentKey(node) : null;
    }
  }
  return ordered.filter((item) => keep.has(getKey(item)));
}
function SearchPicker({
  trigger,
  items,
  getKey,
  renderItem,
  onPick,
  searchKeys,
  filterItems,
  orderItems,
  pinFirst,
  renderItemAction,
  onSearchChange,
  onOpenChange,
  onCloseAutoFocus,
  disabledReason,
  loading,
  fetching,
  disabled,
  placeholder = "Buscar...",
  searchLabel,
  listLabel,
  emptyText,
  emptySearchText,
  loadingText = "Carregando\u2026",
  align = "start",
  matchTriggerWidth,
  footer,
  contentClassName,
  selectedKeys,
  closeOnPick = true,
  getParentKey,
  getDepth
}) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const [active, setActive] = useState(-1);
  const ordered = useMemo(() => orderItems ? orderItems(items) : items, [items, orderItems]);
  const fuse = useMemo(() => searchKeys ? new Fuse([...ordered], { keys: searchKeys, threshold: 0.35, ignoreLocation: true }) : null, [ordered, searchKeys]);
  const query = term.trim();
  const visible = useMemo(() => {
    const found = filterItems ? filterItems(ordered, query) : fuse && query ? fuse.search(query).map((result) => result.item) : [...ordered];
    const shaped = getParentKey && query ? withAncestors(ordered, found, getKey, getParentKey) : found;
    return (pinFirst ? pinItemsFirst(shaped, pinFirst) : shaped).slice(0, MAX_VISIBLE);
  }, [filterItems, fuse, ordered, query, pinFirst, getParentKey, getKey]);
  const selectedSet = useMemo(() => selectedKeys ? new Set(selectedKeys) : null, [selectedKeys]);
  const changeTerm = (next) => {
    setTerm(next);
    setActive(-1);
    onSearchChange?.(next);
  };
  const changeOpen = (next) => {
    setOpen(next);
    setActive(-1);
    if (!next) changeTerm("");
    onOpenChange?.(next);
  };
  const pick = (item) => {
    if (disabledReason?.(item)) return;
    onPick(item);
    if (closeOnPick) changeOpen(false);
  };
  const onKeyDown = (event) => {
    if (event.nativeEvent.isComposing || loading || fetching || disabled) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (visible.length === 0) return;
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((current) => (current + step + visible.length) % visible.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const available = visible.filter((item2) => !disabledReason?.(item2));
      const item = visible[active] ?? (query || available.length === 1 ? available[0] : void 0);
      if (item) pick(item);
    }
  };
  const optionDomId = (index) => `${listId}-opt-${index}`;
  return /* @__PURE__ */ jsxs(Popover, { open, onOpenChange: changeOpen, children: [
    /* @__PURE__ */ jsx(PopoverTrigger, { asChild: true, disabled, children: trigger }),
    /* @__PURE__ */ jsxs(PopoverContent, { align, onCloseAutoFocus, className: cn("p-0", matchTriggerWidth ? "w-[var(--radix-popover-trigger-width)] min-w-[min(420px,calc(100vw-2rem))]" : "w-[min(420px,calc(100vw-2rem))]", contentClassName), children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2 border-b px-3", children: [
        /* @__PURE__ */ jsx(Search, { className: "h-4 w-4 text-muted-foreground", "aria-hidden": true }),
        /* @__PURE__ */ jsx(
          Input,
          {
            value: term,
            onChange: (event) => changeTerm(event.target.value),
            onKeyDown,
            placeholder,
            className: "border-0 px-0 shadow-none focus-visible:ring-0",
            "aria-label": searchLabel,
            "aria-controls": listId,
            "aria-activedescendant": active >= 0 ? optionDomId(active) : void 0,
            autoFocus: true
          }
        ),
        fetching && /* @__PURE__ */ jsx(Loader2, { className: "h-4 w-4 animate-spin text-muted-foreground", "aria-hidden": true })
      ] }),
      /* @__PURE__ */ jsxs("ul", { id: listId, className: "max-h-72 overflow-y-auto p-1", role: "listbox", "aria-label": listLabel, children: [
        /* @__PURE__ */ jsx(AnimatePresence, { initial: false, children: visible.map((item, index) => {
          const reason = disabledReason?.(item) || void 0;
          const action = renderItemAction?.(item);
          const checked = selectedSet ? selectedSet.has(getKey(item)) : void 0;
          const depth = getDepth ? getDepth(item) : 0;
          const option = /* @__PURE__ */ jsxs(
            "button",
            {
              type: "button",
              id: optionDomId(index),
              role: "option",
              "aria-selected": index === active,
              "aria-checked": checked,
              "data-depth": getDepth ? depth : void 0,
              "aria-disabled": reason ? true : void 0,
              disabled: Boolean(reason),
              title: reason,
              onMouseEnter: action ? void 0 : () => setActive(index),
              onClick: () => pick(item),
              className: cn(
                "flex w-full items-center gap-3 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-muted",
                index === active && "bg-muted",
                reason && "cursor-not-allowed opacity-50 hover:bg-transparent",
                action && "pr-10"
              ),
              style: depth ? { paddingLeft: `${0.5 + depth * 1}rem` } : void 0,
              children: [
                selectedSet && /* @__PURE__ */ jsx("span", { className: cn("flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border border-primary/60", checked && "bg-primary text-primary-foreground"), "aria-hidden": true, children: checked && /* @__PURE__ */ jsx(Check, { className: "h-3 w-3" }) }),
                renderItem(item, { searching: Boolean(query), selected: Boolean(checked) })
              ]
            }
          );
          return /* @__PURE__ */ jsxs(
            motion.li,
            {
              layout: "position",
              initial: { opacity: 0 },
              animate: { opacity: 1 },
              exit: { opacity: 0 },
              transition: { duration: 0.12 },
              className: action ? "relative" : void 0,
              onMouseEnter: action ? () => setActive(index) : void 0,
              children: [
                option,
                action && /* @__PURE__ */ jsx("div", { className: "absolute top-1/2 right-1 -translate-y-1/2", children: action })
              ]
            },
            getKey(item)
          );
        }) }),
        !loading && visible.length === 0 && /* @__PURE__ */ jsx("li", { className: "px-2 py-6 text-center text-sm text-muted-foreground", children: query ? emptySearchText : emptyText }),
        loading && /* @__PURE__ */ jsx("li", { className: "px-2 py-6 text-center text-sm text-muted-foreground", children: loadingText })
      ] }),
      footer && /* @__PURE__ */ jsx("div", { className: "border-t p-1", children: footer })
    ] })
  ] });
}

export {
  pinItemsFirst,
  withAncestors,
  SearchPicker
};
