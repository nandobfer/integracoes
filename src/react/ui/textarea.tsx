"use client"

import * as React from "react"

import { cn } from "../lib/utils"
import { useIntegrationsUi } from "../provider"

export interface TextareaProps extends React.ComponentProps<"textarea"> {
    /** Repassado ao `Textarea` do app quando ele troca a peça (ex.: `false` desliga o modo Vim do Opex). */
    vim?: boolean
}

const BaseTextarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(({ className, vim: _vim, ...props }, ref) => (
    <textarea
        ref={ref}
        className={cn(
            "flex min-h-[60px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
            className,
        )}
        {...props}
    />
))
BaseTextarea.displayName = "BaseTextarea"

/** Texto longo. O app pode trocar a peça inteira pelo `ui.Textarea` do `IntegrationsProvider`. */
const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>((props, ref) => {
    const { Textarea: Override } = useIntegrationsUi()
    if (Override) return <Override ref={ref} {...props} />
    return <BaseTextarea ref={ref} {...props} />
})
Textarea.displayName = "Textarea"

export { Textarea }
