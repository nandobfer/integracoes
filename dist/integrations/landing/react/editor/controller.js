"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { acquireChannel, isRealtimeAvailable, releaseChannel } from "../../../../react/runtime.js";
import { applyWithInverse, landingOpTargets } from "../../document/ops.js";
import { findBlock } from "../../document/rules.js";
import { LANDING_EDITOR_CHANNEL, LANDING_EDITOR_EVENTS } from "../../editor-contract.js";
import { landingEditorApi, landingEditorKeys } from "./api.js";
import { commandConflict, conflictMessage, emptyCommandStack, popRedo, popUndo, pushFuture, pushPast, recordCommand } from "./commands.js";
import { fieldAllowsEmpty, fieldDefFor, readField } from "./fields.js";
import { HiddenSectionBar, SlotPlaceholder } from "./PreviewBits.js";
import { LandingDraftSync } from "./sync.js";
import { useLandingCss } from "./useLandingCss.js";
import { useLandingCollaboration } from "./collaboration.js";
const Context = createContext(null);
export function useLandingEditor() {
    const value = useContext(Context);
    if (!value)
        throw new Error("useLandingEditor fora do LandingEditorProvider");
    return value;
}
const newClientId = () => (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID().replace(/-/g, "").slice(0, 16) : Math.random().toString(36).slice(2, 18).padEnd(16, "0"));
function useDraftSync(model, state, onRemoteChange, onSaved) {
    const draft = state.rascunho;
    const [sync] = useState(() => draft
        ? new LandingDraftSync(model, { patch: landingEditorApi.patch, draft: landingEditorApi.draft }, newClientId(), { documento: draft.documento, revisao: draft.revisao }, {
            onRejected: (message) => toast.error(message),
            onRemoteChange: (blocks, by, revisao) => onRemoteChange(blocks, by, revisao),
            onSaved,
        })
        : null);
    useEffect(() => {
        sync?.activate();
        return () => sync?.dispose();
    }, [sync]);
    return sync;
}
const noopSubscribe = () => () => undefined;
export function LandingEditorProvider({ options, state, children }) {
    const model = options.model;
    const queryClient = useQueryClient();
    const usePreview = options.usePreviewContext ?? (() => options.previewContext);
    const previewContext = usePreview();
    const remoteChanges = useRef(new Map());
    const onRemoteChange = useCallback((blocks, by, revisao) => {
        for (const block of blocks)
            remoteChanges.current.set(block, { by, revisao });
    }, []);
    // Edição confirmada entra no histórico do rascunho: o painel relê o estado.
    const onSaved = useCallback((confirmed) => {
        if (confirmed)
            void queryClient.invalidateQueries({ queryKey: landingEditorKeys.state() });
    }, [queryClient]);
    const sync = useDraftSync(model, state, onRemoteChange, onSaved);
    const canEdit = state.capacidades.editar && sync !== null;
    const collab = useLandingCollaboration(canEdit, sync?.clientId ?? "");
    const collabRef = useRef(collab);
    collabRef.current = collab;
    const lockedBy = useCallback((blockId) => {
        const lock = collabRef.current.otherLock(blockId);
        return lock ? (lock.donoNome ?? "Outra pessoa") : null;
    }, []);
    /** Motivo de recusa por trava de outra sessão (ou `null`). */
    const lockRefusal = useCallback((doc, ops) => {
        for (const op of ops) {
            for (const blockId of landingOpTargets(doc, op).blocks) {
                const who = lockedBy(blockId);
                if (who)
                    return `${who} está editando este elemento. Aguarde a liberação.`;
            }
        }
        return null;
    }, [lockedBy]);
    const snapshot = useSyncExternalStore(sync?.subscribe ?? noopSubscribe, () => sync?.getSnapshot() ?? null, () => sync?.getSnapshot() ?? null);
    const doc = snapshot?.doc ?? state.documentoVigente;
    const [device, setDevice] = useState("desktop");
    const [zoom, setZoom] = useState("ajustar");
    const [showEditables, setShowEditables] = useState(true);
    const [animations, setAnimationsState] = useState(true);
    const [animationsRun, setAnimationsRun] = useState(0);
    const setAnimations = useCallback((value) => {
        setAnimationsState(value);
        if (value)
            setAnimationsRun((run) => run + 1);
    }, []);
    const [replays, setReplays] = useState({});
    const replay = useCallback((id) => setReplays((previous) => ({ ...previous, [id]: (previous[id] ?? 0) + 1 })), []);
    const [selection, setSelection] = useState(null);
    const [editing, setEditing] = useState(null);
    const editingRef = useRef(null);
    editingRef.current = editing;
    const [panelTab, setPanelTab] = useState("pagina");
    const [stack, setStack] = useState(emptyCommandStack);
    const stackRef = useRef(stack);
    stackRef.current = stack;
    const snapshotRef = useRef(snapshot);
    snapshotRef.current = snapshot;
    // ── Aplicar e desfazer ──────────────────────────────────────────────────
    const apply = useCallback((ops, { label, key = null, confirm = false, record = true }) => {
        if (!sync)
            return false;
        const current = sync.getSnapshot();
        const refusal = lockRefusal(current.doc, ops);
        if (refusal) {
            toast.warning(refusal);
            return false;
        }
        collabRef.current.touch();
        let inverse;
        try {
            inverse = applyWithInverse(current.doc, ops).inverse;
        }
        catch (error) {
            toast.error(error instanceof Error ? error.message : "Não foi possível aplicar a alteração.");
            return false;
        }
        const result = sync.apply(ops, { key, confirm });
        if (!result.ok) {
            toast.error(result.message);
            return false;
        }
        if (record) {
            const blocks = [...new Set(ops.flatMap((op) => landingOpTargets(current.doc, op).blocks))];
            setStack((previous) => recordCommand(previous, { label, ops, inverse, blocks, revisao: current.revisao, key, at: Date.now() }));
        }
        return true;
    }, [sync, lockRefusal]);
    const runCommand = useCallback((direction) => {
        if (!sync)
            return;
        const { stack: next, command } = direction === "undo" ? popUndo(stackRef.current) : popRedo(stackRef.current);
        if (!command)
            return;
        const who = commandConflict(command, remoteChanges.current, lockedBy);
        if (who) {
            setStack(next);
            toast.warning(conflictMessage(who));
            return;
        }
        const ops = direction === "undo" ? command.inverse : command.ops;
        const result = sync.apply(ops, { confirm: true });
        if (!result.ok) {
            setStack(next);
            toast.error(result.message);
            return;
        }
        const revisao = sync.getSnapshot().revisao;
        setStack(direction === "undo" ? pushFuture(next, { ...command, revisao }) : pushPast(next, { ...command, revisao }));
    }, [sync, lockedBy]);
    // ── Edição no próprio lugar ─────────────────────────────────────────────
    const startEditing = useCallback((blockId, field) => {
        const found = findBlock(sync?.getSnapshot().doc ?? doc, blockId);
        if (!found || !canEdit || model.blocos[found.block.tipo]?.somenteLeitura)
            return;
        setSelection({ kind: "block", id: blockId });
        const who = lockedBy(blockId);
        if (who) {
            toast.warning(`${who} está editando este elemento. Aguarde a liberação.`);
            return;
        }
        setEditing({ blockId, field, original: readField(found.block, field) });
    }, [sync, doc, canEdit, model, lockedBy]);
    const stopEditing = useCallback(() => setEditing(null), []);
    const bridge = useMemo(() => {
        if (!canEdit)
            return null;
        const same = (blockId, field) => editingRef.current?.blockId === blockId && editingRef.current.field === field;
        const key = (blockId, field) => `campo:${blockId}:${field}`;
        const restore = (blockId, field, original) => {
            const found = findBlock(sync.getSnapshot().doc, blockId);
            if (found && readField(found.block, field) !== original)
                sync.apply([{ op: "set-field", bloco: blockId, campo: field, valor: original }], { key: key(blockId, field), confirm: true });
        };
        return {
            isEditing: (blockId, field) => same(blockId, field),
            onFieldInput: (blockId, field, text) => {
                if (!same(blockId, field))
                    return;
                collabRef.current.touch();
                // Digitação: só entra na fila o texto válido (a prévia mostra o que a pessoa digita de qualquer forma).
                sync.apply([{ op: "set-field", bloco: blockId, campo: field, valor: text }], { key: key(blockId, field) });
            },
            onFieldCommit: (blockId, field, text) => {
                const current = editingRef.current;
                if (!current || !same(blockId, field))
                    return;
                setEditing(null);
                const found = findBlock(sync.getSnapshot().doc, blockId);
                const def = found ? fieldDefFor(model, found.block.tipo, field) : null;
                const value = text.trim();
                if (!value && !fieldAllowsEmpty(def)) {
                    restore(blockId, field, current.original);
                    toast.warning("O texto não pode ficar vazio: voltou ao anterior.");
                    return;
                }
                if (value === current.original) {
                    restore(blockId, field, current.original);
                    return;
                }
                const ops = [{ op: "set-field", bloco: blockId, campo: field, valor: value }];
                const result = sync.preview(ops);
                if (!result.ok) {
                    restore(blockId, field, current.original);
                    toast.warning(`${result.message}. O texto voltou ao anterior.`);
                    return;
                }
                sync.apply(ops, { key: key(blockId, field), confirm: true });
                const inverse = [{ op: "set-field", bloco: blockId, campo: field, valor: current.original }];
                setStack((previous) => recordCommand(previous, { label: "Editar texto", ops, inverse, blocks: [blockId], revisao: sync.getSnapshot().revisao, key: null, at: Date.now() }));
            },
            onFieldCancel: (blockId, field) => {
                const current = editingRef.current;
                if (!current || !same(blockId, field))
                    return;
                setEditing(null);
                restore(blockId, field, current.original);
            },
            HiddenSection: HiddenSectionBar,
            SlotPlaceholder,
            replayKey: (id) => replays[id] ?? 0,
        };
    }, [canEdit, sync, model, replays]);
    // ── CSS do rascunho (com espera e cache pela lista de classes) ──────────
    const { css, invalidClasses, failed: cssFailed } = useLandingCss(doc, model);
    // ── Tempo real ───────────────────────────────────────────────────────────
    useEffect(() => {
        if (!sync || !isRealtimeAvailable())
            return;
        const channel = acquireChannel(LANDING_EDITOR_CHANNEL);
        const patched = (payload) => sync.remotePatched(payload);
        const reset = (payload) => {
            void landingEditorApi.draft().then((draft) => {
                sync.reset({ documento: draft.documento, revisao: draft.revisao });
                setStack(emptyCommandStack());
                setEditing(null);
                remoteChanges.current.clear();
            });
            if (payload.motivo === "descartar")
                toast.info(`${payload.porNome ?? "Outra pessoa"} descartou o rascunho: a prévia voltou à versão vigente.`);
            else if (payload.motivo === "restaurar")
                toast.info(`${payload.porNome ?? "Outra pessoa"} restaurou uma versão no rascunho.`);
            void queryClient.invalidateQueries({ queryKey: landingEditorKeys.state() });
        };
        const published = (payload) => {
            toast.success(`Versão ${payload.versao} publicada por ${payload.porNome ?? "outra pessoa"}`);
            void queryClient.invalidateQueries({ queryKey: landingEditorKeys.all });
        };
        channel.bind(LANDING_EDITOR_EVENTS.patched, patched);
        channel.bind(LANDING_EDITOR_EVENTS.reset, reset);
        channel.bind(LANDING_EDITOR_EVENTS.published, published);
        return () => {
            channel.unbind(LANDING_EDITOR_EVENTS.patched, patched);
            channel.unbind(LANDING_EDITOR_EVENTS.reset, reset);
            channel.unbind(LANDING_EDITOR_EVENTS.published, published);
            releaseChannel(LANDING_EDITOR_CHANNEL);
        };
    }, [sync, queryClient]);
    // Trava do bloco selecionado (pega ao selecionar, solta ao sair) e a seleção para os outros.
    const selectedBlock = selection?.kind === "block" ? selection.id : null;
    const selectedSection = selection?.kind === "section" ? selection.id : null;
    useEffect(() => {
        if (!canEdit)
            return;
        collabRef.current.sendSelection(selectedBlock, selectedSection);
        if (!selectedBlock || collabRef.current.otherLock(selectedBlock))
            return;
        void collabRef.current.lock(selectedBlock);
        return () => collabRef.current.unlock(selectedBlock);
    }, [canEdit, selectedBlock, selectedSection]);
    // Seleção que sumiu (outra pessoa removeu) é limpa.
    useEffect(() => {
        if (selection?.kind === "block" && !findBlock(doc, selection.id))
            setSelection(null);
        if (selection?.kind === "section" && !doc.secoes.some((section) => section.id === selection.id))
            setSelection(null);
    }, [doc, selection]);
    const resetDraft = useCallback((draft) => {
        sync?.reset(draft);
        setStack(emptyCommandStack());
        setEditing(null);
        remoteChanges.current.clear();
    }, [sync]);
    const value = {
        options,
        previewContext,
        model,
        state,
        abilities: state.capacidades,
        canEdit,
        doc,
        revisao: snapshot?.revisao ?? 0,
        saveStatus: snapshot?.status ?? "salvo",
        saveError: snapshot?.error ?? null,
        retrySave: () => void sync?.flush(),
        css,
        invalidClasses,
        cssFailed,
        device,
        setDevice,
        zoom,
        setZoom,
        showEditables: canEdit && showEditables,
        setShowEditables,
        animations,
        setAnimations,
        animationsRun,
        replay,
        selection,
        select: setSelection,
        editing,
        startEditing,
        stopEditing,
        panelTab,
        setPanelTab,
        apply,
        check: (ops) => {
            if (!sync)
                return "Sem permissão para editar";
            const refusal = lockRefusal(sync.getSnapshot().doc, ops);
            if (refusal)
                return refusal;
            const result = sync.preview(ops);
            return result.ok ? null : result.message;
        },
        undo: () => runCommand("undo"),
        redo: () => runCommand("redo"),
        canUndo: stack.past.length > 0,
        canRedo: stack.future.length > 0,
        bridge,
        resetDraft,
        hasUnsaved: () => sync?.hasUnsaved ?? false,
        collab,
        lockedBy,
    };
    return _jsx(Context.Provider, { value: value, children: children });
}
