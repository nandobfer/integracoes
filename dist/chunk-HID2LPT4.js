"use client";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "./chunk-MROGUQF5.js";
import {
  cn
} from "./chunk-EO3XVD6N.js";

// src/integrations/ia/features/ai/components/model-picker/ModelFavoriteButton.tsx
import { motion, useReducedMotion } from "framer-motion";
import { Star } from "lucide-react";
import { jsx, jsxs } from "react/jsx-runtime";
var FAVORITE_MODEL_LABEL = "Favoritar modelo";
var UNFAVORITE_MODEL_LABEL = "Remover dos favoritos";
function ModelFavoriteButton({ favorite, onToggle }) {
  const reduce = useReducedMotion();
  const label = favorite ? UNFAVORITE_MODEL_LABEL : FAVORITE_MODEL_LABEL;
  return /* @__PURE__ */ jsx(TooltipProvider, { delayDuration: 300, children: /* @__PURE__ */ jsxs(Tooltip, { children: [
    /* @__PURE__ */ jsx(TooltipTrigger, { asChild: true, children: /* @__PURE__ */ jsx(
      "button",
      {
        type: "button",
        "aria-label": label,
        "aria-pressed": favorite,
        onMouseDown: (event) => event.preventDefault(),
        onClick: (event) => {
          event.stopPropagation();
          onToggle();
        },
        className: "flex size-7 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-background/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        children: /* @__PURE__ */ jsx(motion.span, { initial: reduce ? false : { scale: 0.6 }, animate: { scale: 1 }, transition: { type: "spring", stiffness: 500, damping: 18 }, className: "flex", children: /* @__PURE__ */ jsx(Star, { "aria-hidden": true, className: cn("size-4", favorite && "fill-primary text-primary") }) }, favorite ? "on" : "off")
      }
    ) }),
    /* @__PURE__ */ jsx(TooltipContent, { className: "text-xs", children: label })
  ] }) });
}

export {
  FAVORITE_MODEL_LABEL,
  UNFAVORITE_MODEL_LABEL,
  ModelFavoriteButton
};
