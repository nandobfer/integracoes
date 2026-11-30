"use client";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
export const SectionDraftContext = createContext(null);
/**
 * Lado da página: junta o rascunho da integração (Geral) com o do card registrado. "Alterado" vale se qualquer um
 * mudou; Salvar grava primeiro o Geral (se mudou) e depois o card (se mudou), parando no primeiro erro; Desfazer
 * restaura os dois; o carregando vale enquanto qualquer um grava.
 */
export function useSectionDraftHost(page) {
    const [section, setSection] = useState({ dirty: false, pending: false });
    const actions = useRef(null);
    const context = useMemo(() => ({
        report: setSection,
        register: (next) => {
            actions.current = next;
        },
    }), []);
    return {
        context,
        dirty: page.dirty || section.dirty,
        pending: page.pending || section.pending,
        saveAll: async () => {
            if (page.dirty && !(await page.onSave()))
                return false;
            if (section.dirty && actions.current)
                return actions.current.save();
            return true;
        },
        undoAll: () => {
            page.onUndo();
            actions.current?.undo();
        },
    };
}
/**
 * Liga o rascunho de um card ao rodapé "Desfazer"/"Salvar" da página da integração: a página fica com um só
 * par de botões, que grava e desfaz também o card. Fora da página (sem provedor), não faz nada.
 */
export function useSectionDraft({ dirty, pending, save, undo }) {
    const ctx = useContext(SectionDraftContext);
    const latest = useRef({ save, undo });
    useEffect(() => {
        latest.current = { save, undo };
    });
    useEffect(() => {
        if (!ctx)
            return;
        ctx.register({ save: () => latest.current.save(), undo: () => latest.current.undo() });
        return () => {
            ctx.register(null);
            ctx.report({ dirty: false, pending: false });
        };
    }, [ctx]);
    useEffect(() => {
        ctx?.report({ dirty, pending });
    }, [ctx, dirty, pending]);
}
