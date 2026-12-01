"use client"

import { useMarkdownRenderer } from "../../../react/provider"

/** Markdown pelo renderizador do app (`slots.renderMarkdown`); sem ele, o texto com as quebras de linha. */
export function MarkdownText({ children }: { children: string }) {
    const render = useMarkdownRenderer()
    return render ? <>{render(children)}</> : <div className="whitespace-pre-wrap text-sm">{children}</div>
}
