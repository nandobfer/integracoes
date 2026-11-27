"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Label } from "../ui/label.js";
import { cn } from "../lib/utils.js";
export function FilterGroup({ label, children, className }) {
    return (_jsxs("div", { className: cn("flex flex-col gap-2", className), children: [_jsx(Label, { className: "text-[10px] font-bold uppercase tracking-wider text-muted-foreground", children: label }), children] }));
}
