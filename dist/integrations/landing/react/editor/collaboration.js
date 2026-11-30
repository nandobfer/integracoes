"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { acquireChannel, apiErrorMessage, isRealtimeAvailable, releaseChannel } from "../../../../react/runtime.js";
import { LANDING_CLIENT_EVENT_INTERVAL_MS, LANDING_CLIENT_EVENTS, LANDING_EDITOR_CHANNEL, LANDING_EDITOR_EVENTS, LANDING_LOCK_HEARTBEAT_MS, landingCursorEventSchema, landingSelectionEventSchema, } from "../../editor-contract.js";
import { landingEditorApi } from "./api.js";
const parseMember = (member) => {
    const info = (member.info ?? {});
    return { id: member.id, nome: typeof info.nome === "string" && info.nome ? info.nome : "Alguém", cor: typeof info.cor === "string" && /^[a-z0-9-]{1,30}$/.test(info.cor) ? info.cor : "primary" };
};
const CURSOR_STALE_MS = 15_000;
export function useLandingCollaboration(enabled, clientId) {
    const [locks, setLocks] = useState([]);
    const locksRef = useRef([]);
    locksRef.current = locks;
    const [members, setMembers] = useState([]);
    const [me, setMe] = useState(null);
    const [cursors, setCursors] = useState(new Map());
    const [selections, setSelections] = useState(new Map());
    const channelRef = useRef(null);
    const held = useRef(new Set());
    const interacted = useRef(false);
    const lastSent = useRef(0);
    const pendingCursor = useRef(null);
    const membersRef = useRef(new Map());
    const refreshLocks = useCallback(() => {
        if (!enabled)
            return;
        void landingEditorApi
            .locks()
            .then(setLocks)
            .catch(() => undefined);
    }, [enabled]);
    // Travas: leitura inicial, sinal a cada 10 s e liberação ao sair.
    useEffect(() => {
        if (!enabled)
            return;
        refreshLocks();
        const timer = setInterval(() => {
            // Também mantém as travas da IA pedidas daqui (a proposta pronta vale até aplicar ou descartar).
            if (!held.current.size && !locksRef.current.some((lock) => lock.clientId === clientId))
                return;
            const interacao = interacted.current;
            interacted.current = false;
            void landingEditorApi.heartbeat({ clientId, interacao }).catch(() => undefined);
        }, LANDING_LOCK_HEARTBEAT_MS);
        const releaseAll = () => {
            for (const blocoId of held.current)
                void landingEditorApi.unlock({ blocoId, clientId }).catch(() => undefined);
            held.current.clear();
        };
        window.addEventListener("pagehide", releaseAll);
        return () => {
            clearInterval(timer);
            window.removeEventListener("pagehide", releaseAll);
            releaseAll();
        };
    }, [enabled, clientId, refreshLocks]);
    // Presença, avisos de trava e client events.
    useEffect(() => {
        if (!enabled || !isRealtimeAvailable())
            return;
        const channel = acquireChannel(LANDING_EDITOR_CHANNEL);
        channelRef.current = channel;
        const syncMembers = () => {
            const list = new Map();
            channel.members?.each((member) => list.set(member.id, parseMember(member)));
            membersRef.current = list;
            setMembers([...list.values()]);
            setMe(channel.members?.me?.id ?? null);
        };
        const onRemoved = (member) => {
            syncMembers();
            setCursors((previous) => {
                const next = new Map(previous);
                next.delete(member.id);
                return next;
            });
            setSelections((previous) => {
                const next = new Map(previous);
                next.delete(member.id);
                return next;
            });
            refreshLocks();
        };
        const onCursor = (data, metadata) => {
            const parsed = landingCursorEventSchema.safeParse(data);
            const member = metadata?.user_id ? membersRef.current.get(metadata.user_id) : undefined;
            if (!parsed.success || !member)
                return;
            setCursors((previous) => new Map(previous).set(member.id, { member, ...parsed.data, at: Date.now() }));
        };
        const onSelection = (data, metadata) => {
            const parsed = landingSelectionEventSchema.safeParse(data);
            const member = metadata?.user_id ? membersRef.current.get(metadata.user_id) : undefined;
            if (!parsed.success || !member)
                return;
            setSelections((previous) => new Map(previous).set(member.id, { member, ...parsed.data }));
        };
        const handlers = [
            ["pusher:subscription_succeeded", syncMembers],
            ["pusher:member_added", syncMembers],
            ["pusher:member_removed", onRemoved],
            [LANDING_EDITOR_EVENTS.locks, refreshLocks],
            [LANDING_CLIENT_EVENTS.cursor, onCursor],
            [LANDING_CLIENT_EVENTS.selection, onSelection],
        ];
        for (const [event, handler] of handlers)
            channel.bind(event, handler);
        syncMembers();
        const sweep = setInterval(() => {
            setCursors((previous) => {
                const fresh = [...previous].filter(([, cursor]) => Date.now() - cursor.at < CURSOR_STALE_MS);
                return fresh.length === previous.size ? previous : new Map(fresh);
            });
        }, 5000);
        return () => {
            clearInterval(sweep);
            for (const [event, handler] of handlers)
                channel.unbind(event, handler);
            channelRef.current = null;
            releaseChannel(LANDING_EDITOR_CHANNEL);
        };
    }, [enabled, refreshLocks]);
    const lock = useCallback(async (blocoId) => {
        if (!enabled)
            return false;
        interacted.current = true;
        try {
            setLocks(await landingEditorApi.lock({ blocoId, clientId }));
            held.current.add(blocoId);
            return true;
        }
        catch (error) {
            toast.warning(apiErrorMessage(error, "Não foi possível começar a editar este elemento."));
            refreshLocks();
            return false;
        }
    }, [enabled, clientId, refreshLocks]);
    const unlock = useCallback((blocoId) => {
        if (!held.current.delete(blocoId))
            return;
        setLocks((previous) => previous.filter((item) => !(item.blocoId === blocoId && item.clientId === clientId)));
        void landingEditorApi.unlock({ blocoId, clientId }).catch(() => undefined);
    }, [clientId]);
    const send = useCallback((event, data) => {
        try {
            channelRef.current?.trigger?.(event, data);
        }
        catch {
            // Client events desligados no servidor: a presença segue sem cursores.
        }
    }, []);
    const sendCursor = useCallback((x, y, modo) => {
        const payload = { x: Math.round(x), y: Math.round(y), modo };
        const wait = LANDING_CLIENT_EVENT_INTERVAL_MS - (Date.now() - lastSent.current);
        if (pendingCursor.current)
            clearTimeout(pendingCursor.current);
        if (wait <= 0) {
            lastSent.current = Date.now();
            send(LANDING_CLIENT_EVENTS.cursor, payload);
        }
        else
            pendingCursor.current = setTimeout(() => {
                lastSent.current = Date.now();
                send(LANDING_CLIENT_EVENTS.cursor, payload);
            }, wait);
    }, [send]);
    const sendSelection = useCallback((blocoId, secaoId) => send(LANDING_CLIENT_EVENTS.selection, { blocoId, secaoId }), [send]);
    const others = (list) => [...list.values()].filter((item) => item.member.id !== me);
    return {
        clientId,
        locks,
        otherLock: (blockId) => locks.find((item) => item.blocoId === blockId && item.clientId !== clientId) ?? null,
        lock,
        unlock,
        touch: () => {
            interacted.current = true;
        },
        members,
        me,
        cursors: others(cursors),
        selections: others(selections),
        sendCursor,
        sendSelection,
        refreshLocks,
    };
}
