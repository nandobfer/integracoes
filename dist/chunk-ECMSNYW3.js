"use client";
import {
  useIntegrationsUi
} from "./chunk-BKTMTSRT.js";
import {
  cn
} from "./chunk-EO3XVD6N.js";

// src/react/ui/textarea.tsx
import * as React from "react";
import { jsx } from "react/jsx-runtime";
var BaseTextarea = React.forwardRef(({ className, vim: _vim, ...props }, ref) => /* @__PURE__ */ jsx(
  "textarea",
  {
    ref,
    className: cn(
      "flex min-h-[60px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
      className
    ),
    ...props
  }
));
BaseTextarea.displayName = "BaseTextarea";
var Textarea = React.forwardRef((props, ref) => {
  const { Textarea: Override } = useIntegrationsUi();
  if (Override) return /* @__PURE__ */ jsx(Override, { ref, ...props });
  return /* @__PURE__ */ jsx(BaseTextarea, { ref, ...props });
});
Textarea.displayName = "Textarea";

export {
  Textarea
};
