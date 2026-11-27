"use client";
import { useEffect, useRef, useState } from "react";
import { useMaximizedFrame } from "../../hooks/useMaximizedFrame.js";
import { isSearchEscape } from "../DebugSearchBar.js";
/** Estado "maximizado" do painel de logs: moldura sobre `[data-dashboard-content]` e Esc para restaurar. */
/** `active`: coluna de logs aberta ao lado do formulário. */
export function useLogsMaximized(active) {
    const logsCardRef = useRef(null);
    const [logsMaximized, setLogsMaximized] = useState(false);
    // Fechar a coluna (ou desligar o debug) tira o painel: volta a "restaurado" (ajuste durante o render, sem efeito).
    if (!active && logsMaximized)
        setLogsMaximized(false);
    useMaximizedFrame(logsCardRef, logsMaximized && active);
    useEffect(() => {
        if (!logsMaximized)
            return;
        const onKeyDown = (event) => {
            // Esc com texto na busca é da busca (limpa); o seguinte restaura.
            if (event.key !== "Escape" || event.defaultPrevented || isSearchEscape(event))
                return;
            setLogsMaximized(false);
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [logsMaximized]);
    return { logsCardRef, logsMaximized, setLogsMaximized };
}
