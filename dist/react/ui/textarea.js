"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import * as React from "react";
import { cn } from "../lib/utils.js";
import { useIntegrationsUi } from "../provider.js";
const BaseTextarea = React.forwardRef(({ className, vim: _vim, ...props }, ref) => (_jsx("textarea", { ref: ref, className: cn("flex min-h-[60px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm", className), ...props })));
BaseTextarea.displayName = "BaseTextarea";
/** Texto longo. O app pode trocar a peça inteira pelo `ui.Textarea` do `IntegrationsProvider`. */
const Textarea = React.forwardRef((props, ref) => {
    const { Textarea: Override } = useIntegrationsUi();
    if (Override)
        return _jsx(Override, { ref: ref, ...props });
    return _jsx(BaseTextarea, { ref: ref, ...props });
});
Textarea.displayName = "Textarea";
export { Textarea };
