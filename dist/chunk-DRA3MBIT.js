"use client";
import {
  Button
} from "./chunk-W7QMT3AH.js";

// src/react/list/CadastroHeader.tsx
import { jsx, jsxs } from "react/jsx-runtime";
var CadastroHeader = ({ title, description, actionLabel, onAction, actionIcon, children }) => {
  return /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-4", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "text-lg font-semibold md:text-2xl", children: title }),
        /* @__PURE__ */ jsx("p", { className: "text-sm text-muted-foreground mt-1", children: description })
      ] }),
      actionLabel && onAction && /* @__PURE__ */ jsxs(Button, { onClick: onAction, className: "h-9 px-4", children: [
        actionIcon && /* @__PURE__ */ jsx("span", { className: "mr-2", children: actionIcon }),
        actionLabel
      ] })
    ] }),
    children
  ] });
};

export {
  CadastroHeader
};
