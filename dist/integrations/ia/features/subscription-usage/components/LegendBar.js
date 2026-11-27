"use client";
import { jsx as _jsx } from "react/jsx-runtime";
/** Marca da legenda no desenho do Console: barrinha vertical cheia (séries) ou pontilhada (teto mensal). */
export function LegendBar({ color, dotted = false }) {
    if (dotted) {
        return (_jsx("span", { className: "inline-flex h-3 w-[3px] shrink-0 flex-col justify-between", "aria-hidden": true, children: [0, 1, 2].map((index) => (_jsx("span", { className: "block h-[2px] w-[3px] rounded-full", style: { backgroundColor: color } }, index))) }));
    }
    return _jsx("span", { className: "inline-block h-3 w-[3px] shrink-0 rounded-full", style: { backgroundColor: color }, "aria-hidden": true });
}
