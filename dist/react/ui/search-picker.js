"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useId, useMemo, useState } from "react";
import Fuse from "fuse.js";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2, Search } from "lucide-react";
import { Input } from "./input.js";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.js";
import { cn } from "../lib/utils.js";
const MAX_VISIBLE = 100;
/**
 * Busca com lista em popover para escolher UM item de uma lista grande (produto, oferta, item da
 * oferta): campo de busca, opções ricas com entrada/saída animadas, ↑/↓ + Enter para escolher e
 * Esc para fechar. Fecha e limpa a busca ao escolher. A ordem das opções é a recebida, salvo
 * `orderItems` (ex.: uso recente).
 */
/** Separação estável: os itens fixados primeiro, cada bloco na ordem recebida. */
export function pinItemsFirst(items, isPinned) {
    const pinned = [];
    const rest = [];
    for (const item of items)
        (isPinned(item) ? pinned : rest).push(item);
    return [...pinned, ...rest];
}
/**
 * Resultados de busca numa árvore com os ancestrais de cada um (na ordem original), para o resultado
 * aparecer dentro do seu caminho.
 */
export function withAncestors(ordered, found, getKey, getParentKey) {
    const byKey = new Map(ordered.map((item) => [getKey(item), item]));
    const keep = new Set();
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
export function SearchPicker({ trigger, items, getKey, renderItem, onPick, searchKeys, filterItems, orderItems, pinFirst, renderItemAction, onSearchChange, onOpenChange, onCloseAutoFocus, disabledReason, loading, fetching, disabled, placeholder = "Buscar...", searchLabel, listLabel, emptyText, emptySearchText, loadingText = "Carregando…", align = "start", matchTriggerWidth, footer, contentClassName, selectedKeys, closeOnPick = true, getParentKey, getDepth, }) {
    const listId = useId();
    const [open, setOpen] = useState(false);
    const [term, setTerm] = useState("");
    const [active, setActive] = useState(-1);
    const ordered = useMemo(() => (orderItems ? orderItems(items) : items), [items, orderItems]);
    const fuse = useMemo(() => (searchKeys ? new Fuse([...ordered], { keys: searchKeys, threshold: 0.35, ignoreLocation: true }) : null), [ordered, searchKeys]);
    const query = term.trim();
    const visible = useMemo(() => {
        const found = filterItems ? filterItems(ordered, query) : fuse && query ? fuse.search(query).map((result) => result.item) : [...ordered];
        const shaped = getParentKey && query ? withAncestors(ordered, found, getKey, getParentKey) : found;
        return (pinFirst ? pinItemsFirst(shaped, pinFirst) : shaped).slice(0, MAX_VISIBLE);
    }, [filterItems, fuse, ordered, query, pinFirst, getParentKey, getKey]);
    const selectedSet = useMemo(() => (selectedKeys ? new Set(selectedKeys) : null), [selectedKeys]);
    const changeTerm = (next) => {
        setTerm(next);
        setActive(-1);
        onSearchChange?.(next);
    };
    const changeOpen = (next) => {
        setOpen(next);
        setActive(-1);
        if (!next)
            changeTerm("");
        onOpenChange?.(next);
    };
    const pick = (item) => {
        if (disabledReason?.(item))
            return;
        onPick(item);
        if (closeOnPick)
            changeOpen(false);
    };
    const onKeyDown = (event) => {
        if (event.nativeEvent.isComposing || loading || fetching || disabled)
            return;
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            if (visible.length === 0)
                return;
            const step = event.key === "ArrowDown" ? 1 : -1;
            setActive((current) => (current + step + visible.length) % visible.length);
        }
        else if (event.key === "Enter") {
            event.preventDefault();
            const available = visible.filter((item) => !disabledReason?.(item));
            const item = visible[active] ?? (query || available.length === 1 ? available[0] : undefined);
            if (item)
                pick(item);
        }
    };
    const optionDomId = (index) => `${listId}-opt-${index}`;
    return (_jsxs(Popover, { open: open, onOpenChange: changeOpen, children: [_jsx(PopoverTrigger, { asChild: true, disabled: disabled, children: trigger }), _jsxs(PopoverContent, { align: align, onCloseAutoFocus: onCloseAutoFocus, className: cn("p-0", matchTriggerWidth ? "w-[var(--radix-popover-trigger-width)] min-w-[min(420px,calc(100vw-2rem))]" : "w-[min(420px,calc(100vw-2rem))]", contentClassName), children: [_jsxs("div", { className: "flex items-center gap-2 border-b px-3", children: [_jsx(Search, { className: "h-4 w-4 text-muted-foreground", "aria-hidden": true }), _jsx(Input, { value: term, onChange: (event) => changeTerm(event.target.value), onKeyDown: onKeyDown, placeholder: placeholder, className: "border-0 px-0 shadow-none focus-visible:ring-0", "aria-label": searchLabel, "aria-controls": listId, "aria-activedescendant": active >= 0 ? optionDomId(active) : undefined, autoFocus: true }), fetching && _jsx(Loader2, { className: "h-4 w-4 animate-spin text-muted-foreground", "aria-hidden": true })] }), _jsxs("ul", { id: listId, className: "max-h-72 overflow-y-auto p-1", role: "listbox", "aria-label": listLabel, children: [_jsx(AnimatePresence, { initial: false, children: visible.map((item, index) => {
                                    const reason = disabledReason?.(item) || undefined;
                                    const action = renderItemAction?.(item);
                                    const checked = selectedSet ? selectedSet.has(getKey(item)) : undefined;
                                    const depth = getDepth ? getDepth(item) : 0;
                                    const option = (_jsxs("button", { type: "button", id: optionDomId(index), role: "option", "aria-selected": index === active, "aria-checked": checked, "data-depth": getDepth ? depth : undefined, "aria-disabled": reason ? true : undefined, disabled: Boolean(reason), title: reason, onMouseEnter: action ? undefined : () => setActive(index), onClick: () => pick(item), className: cn("flex w-full items-center gap-3 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-muted", index === active && "bg-muted", reason && "cursor-not-allowed opacity-50 hover:bg-transparent", action && "pr-10"), style: depth ? { paddingLeft: `${0.5 + depth * 1}rem` } : undefined, children: [selectedSet && (_jsx("span", { className: cn("flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border border-primary/60", checked && "bg-primary text-primary-foreground"), "aria-hidden": true, children: checked && _jsx(Check, { className: "h-3 w-3" }) })), renderItem(item, { searching: Boolean(query), selected: Boolean(checked) })] }));
                                    return (_jsxs(motion.li, { layout: "position", initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.12 }, className: action ? "relative" : undefined, onMouseEnter: action ? () => setActive(index) : undefined, children: [option, action && _jsx("div", { className: "absolute top-1/2 right-1 -translate-y-1/2", children: action })] }, getKey(item)));
                                }) }), !loading && visible.length === 0 && _jsx("li", { className: "px-2 py-6 text-center text-sm text-muted-foreground", children: query ? emptySearchText : emptyText }), loading && _jsx("li", { className: "px-2 py-6 text-center text-sm text-muted-foreground", children: loadingText })] }), footer && _jsx("div", { className: "border-t p-1", children: footer })] })] }));
}
