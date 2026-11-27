"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Button } from "../ui/button.js";
export const CadastroHeader = ({ title, description, actionLabel, onAction, actionIcon, children }) => {
    return (_jsxs("div", { className: "flex flex-col gap-4", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("div", { children: [_jsx("h1", { className: "text-lg font-semibold md:text-2xl", children: title }), _jsx("p", { className: "text-sm text-muted-foreground mt-1", children: description })] }), actionLabel && onAction && (_jsxs(Button, { onClick: onAction, className: "h-9 px-4", children: [actionIcon && _jsx("span", { className: "mr-2", children: actionIcon }), actionLabel] }))] }), children] }));
};
