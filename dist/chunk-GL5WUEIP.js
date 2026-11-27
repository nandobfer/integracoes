"use client";
import {
  cn
} from "./chunk-EO3XVD6N.js";

// src/react/central/explorer/SchemaTree.tsx
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { describeSchemaType, resolveSchema } from "@nandobfer/integracoes/modules/core/openapi/examples";
import { jsx, jsxs } from "react/jsx-runtime";
function childrenOf(node) {
  if (!node) return [];
  if (node.properties) {
    const required = new Set(node.required ?? []);
    return Object.entries(node.properties).map(([key, child]) => ({ label: key, node: child, required: required.has(key) }));
  }
  if (node.items) return [{ label: "[item]", node: node.items }];
  const alternatives = node.oneOf ?? node.anyOf;
  if (alternatives) return alternatives.map((alt, index) => ({ label: alt.title ?? alt.ref ?? `${node.oneOf ? "oneOf" : "anyOf"} ${index + 1}`, node: alt }));
  if (node.additionalProperties && typeof node.additionalProperties === "object") {
    return [{ label: "[chave]", node: node.additionalProperties }];
  }
  return [];
}
function Constraints({ node }) {
  const parts = [];
  if (node.enum) parts.push(`enum: ${node.enum.map((v) => JSON.stringify(v)).join(", ")}`);
  if (node.default !== void 0) parts.push(`padr\xE3o: ${JSON.stringify(node.default)}`);
  if (node.minimum !== void 0) parts.push(`m\xEDn. ${node.minimum}`);
  if (node.maximum !== void 0) parts.push(`m\xE1x. ${node.maximum}`);
  if (node.minLength !== void 0) parts.push(`tam. m\xEDn. ${node.minLength}`);
  if (node.maxLength !== void 0) parts.push(`tam. m\xE1x. ${node.maxLength}`);
  if (node.pattern) parts.push(`padr\xE3o regex: ${node.pattern}`);
  if (parts.length === 0) return null;
  return /* @__PURE__ */ jsx("p", { className: "font-mono text-[11px] text-muted-foreground", children: parts.join(" \xB7 ") });
}
function SchemaRow({
  label,
  node,
  required,
  schemas,
  onOpenRef,
  depth,
  defaultDepth,
  trail
}) {
  const resolved = resolveSchema(node, schemas);
  const circular = Boolean(node.ref && trail.has(node.ref)) || node.circular;
  const kids = circular ? [] : childrenOf(resolved);
  const [open, setOpen] = useState(depth < defaultDepth);
  const nextTrail = node.ref ? new Set(trail).add(node.ref) : trail;
  return /* @__PURE__ */ jsxs("li", { children: [
    /* @__PURE__ */ jsxs("div", { className: "flex items-start gap-1.5 py-1", children: [
      /* @__PURE__ */ jsx(
        "button",
        {
          type: "button",
          onClick: () => setOpen((v) => !v),
          disabled: kids.length === 0,
          className: cn("mt-0.5 rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted", kids.length === 0 && "invisible"),
          "aria-label": open ? `Recolher ${label}` : `Expandir ${label}`,
          "aria-expanded": open,
          children: /* @__PURE__ */ jsx(motion.span, { className: "flex", animate: { rotate: open ? 90 : 0 }, transition: { duration: 0.15 }, children: /* @__PURE__ */ jsx(ChevronRight, { className: "h-3.5 w-3.5" }) })
        }
      ),
      /* @__PURE__ */ jsxs("div", { className: "min-w-0 flex-1", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-baseline gap-x-2 gap-y-0.5", children: [
          /* @__PURE__ */ jsx("span", { className: "font-mono text-xs font-medium", children: label }),
          required && /* @__PURE__ */ jsx("span", { className: "text-[10px] font-semibold uppercase text-destructive", children: "obrigat\xF3rio" }),
          node.ref && onOpenRef ? /* @__PURE__ */ jsx("button", { type: "button", onClick: () => onOpenRef(node.ref), className: "font-mono text-xs text-primary hover:underline", children: node.ref }) : /* @__PURE__ */ jsx("span", { className: "font-mono text-xs text-muted-foreground", children: describeSchemaType(resolved ?? node) }),
          resolved?.readOnly && /* @__PURE__ */ jsx("span", { className: "text-[10px] uppercase text-muted-foreground", children: "somente leitura" }),
          resolved?.deprecated && /* @__PURE__ */ jsx("span", { className: "text-[10px] uppercase text-amber-600", children: "obsoleto" }),
          circular && /* @__PURE__ */ jsx("span", { className: "text-[10px] uppercase text-muted-foreground", children: "refer\xEAncia circular" })
        ] }),
        resolved?.description && /* @__PURE__ */ jsx("p", { className: "text-xs text-muted-foreground", children: resolved.description }),
        resolved && /* @__PURE__ */ jsx(Constraints, { node: resolved })
      ] })
    ] }),
    /* @__PURE__ */ jsx(AnimatePresence, { initial: false, children: open && kids.length > 0 && /* @__PURE__ */ jsx(
      motion.ul,
      {
        initial: { height: 0, opacity: 0 },
        animate: { height: "auto", opacity: 1 },
        exit: { height: 0, opacity: 0 },
        transition: { duration: 0.2, ease: "easeOut" },
        className: "ml-3 overflow-hidden border-l border-border pl-2",
        children: kids.map((kid) => /* @__PURE__ */ jsx(
          SchemaRow,
          {
            ...kid,
            schemas,
            onOpenRef,
            depth: depth + 1,
            defaultDepth,
            trail: nextTrail
          },
          kid.label
        ))
      }
    ) })
  ] });
}
function SchemaTree({ node, schemas, onOpenRef, defaultDepth = 1 }) {
  if (!node) return /* @__PURE__ */ jsx("p", { className: "text-xs text-muted-foreground", children: "Sem schema declarado." });
  const resolved = resolveSchema(node, schemas);
  const kids = childrenOf(resolved);
  const trail = new Set(node.ref ? [node.ref] : []);
  if (kids.length === 0) {
    return /* @__PURE__ */ jsxs("div", { className: "space-y-0.5", children: [
      /* @__PURE__ */ jsx("span", { className: "font-mono text-xs text-muted-foreground", children: describeSchemaType(resolved ?? node) }),
      resolved?.description && /* @__PURE__ */ jsx("p", { className: "text-xs text-muted-foreground", children: resolved.description }),
      resolved && /* @__PURE__ */ jsx(Constraints, { node: resolved })
    ] });
  }
  return /* @__PURE__ */ jsx("ul", { className: "text-sm", children: kids.map((kid) => /* @__PURE__ */ jsx(SchemaRow, { ...kid, schemas, onOpenRef, depth: 0, defaultDepth, trail }, kid.label)) });
}

export {
  SchemaTree
};
