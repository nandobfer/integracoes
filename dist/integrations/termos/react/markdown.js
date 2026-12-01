"use client";
import { Fragment as _Fragment, jsx as _jsx } from "react/jsx-runtime";
import { useMarkdownRenderer } from "../../../react/provider.js";
/** Markdown pelo renderizador do app (`slots.renderMarkdown`); sem ele, o texto com as quebras de linha. */
export function MarkdownText({ children }) {
    const render = useMarkdownRenderer();
    return render ? _jsx(_Fragment, { children: render(children) }) : _jsx("div", { className: "whitespace-pre-wrap text-sm", children: children });
}
