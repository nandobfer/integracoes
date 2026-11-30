"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { acquireChannel, apiErrorMessage, isRealtimeAvailable, releaseChannel, type RealtimeChannelHandle } from "../../../../react/runtime"
import type { LandingDevice } from "../../document/tokens"
import {
    LANDING_CLIENT_EVENT_INTERVAL_MS,
    LANDING_CLIENT_EVENTS,
    LANDING_EDITOR_CHANNEL,
    LANDING_EDITOR_EVENTS,
    LANDING_LOCK_HEARTBEAT_MS,
    landingCursorEventSchema,
    landingSelectionEventSchema,
    type LandingLockDto,
} from "../../editor-contract"
import { landingEditorApi } from "./api"

/**
 * Edição simultânea no navegador: travas (a do elemento selecionado, com sinal a cada 10 s), presença (quem está no
 * editor, com nome e cor) e os client events de cursor e seleção (no máximo 10 por segundo, sem gravação; o formato é
 * conferido ao receber, porque não passa pelo servidor). Sem tempo real, só as travas (relidas ao agir).
 */

export interface LandingPresenceMember {
    id: string
    nome: string
    /** Token da cor (`chart-1`…`chart-6`); a amostra usa `var(--{cor})`. */
    cor: string
}

export interface LandingRemoteCursor {
    member: LandingPresenceMember
    x: number
    y: number
    modo: LandingDevice
    at: number
}

export interface LandingRemoteSelection {
    member: LandingPresenceMember
    blocoId: string | null
    secaoId: string | null
}

const parseMember = (member: { id: string; info: unknown }): LandingPresenceMember => {
    const info = (member.info ?? {}) as { nome?: unknown; cor?: unknown }
    return { id: member.id, nome: typeof info.nome === "string" && info.nome ? info.nome : "Alguém", cor: typeof info.cor === "string" && /^[a-z0-9-]{1,30}$/.test(info.cor) ? info.cor : "primary" }
}

const CURSOR_STALE_MS = 15_000

export interface LandingCollaboration {
    clientId: string
    locks: LandingLockDto[]
    /** Trava de OUTRA sessão no bloco (ou `null`). */
    otherLock(blockId: string): LandingLockDto | null
    /** Pega a trava (recusa com o motivo). */
    lock(blockId: string): Promise<boolean>
    unlock(blockId: string): void
    /** Houve interação (o sinal seguinte também renova a interação). */
    touch(): void
    members: LandingPresenceMember[]
    me: string | null
    cursors: LandingRemoteCursor[]
    selections: LandingRemoteSelection[]
    sendCursor(x: number, y: number, modo: LandingDevice): void
    sendSelection(blocoId: string | null, secaoId: string | null): void
    refreshLocks(): void
}

export function useLandingCollaboration(enabled: boolean, clientId: string): LandingCollaboration {
    const [locks, setLocks] = useState<LandingLockDto[]>([])
    const locksRef = useRef<LandingLockDto[]>([])
    locksRef.current = locks
    const [members, setMembers] = useState<LandingPresenceMember[]>([])
    const [me, setMe] = useState<string | null>(null)
    const [cursors, setCursors] = useState<Map<string, LandingRemoteCursor>>(new Map())
    const [selections, setSelections] = useState<Map<string, LandingRemoteSelection>>(new Map())
    const channelRef = useRef<RealtimeChannelHandle | null>(null)
    const held = useRef(new Set<string>())
    const interacted = useRef(false)
    const lastSent = useRef(0)
    const pendingCursor = useRef<ReturnType<typeof setTimeout> | null>(null)
    const membersRef = useRef(new Map<string, LandingPresenceMember>())

    const refreshLocks = useCallback(() => {
        if (!enabled) return
        void landingEditorApi
            .locks()
            .then(setLocks)
            .catch(() => undefined)
    }, [enabled])

    // Travas: leitura inicial, sinal a cada 10 s e liberação ao sair.
    useEffect(() => {
        if (!enabled) return
        refreshLocks()
        const timer = setInterval(() => {
            // Também mantém as travas da IA pedidas daqui (a proposta pronta vale até aplicar ou descartar).
            if (!held.current.size && !locksRef.current.some((lock) => lock.clientId === clientId)) return
            const interacao = interacted.current
            interacted.current = false
            void landingEditorApi.heartbeat({ clientId, interacao }).catch(() => undefined)
        }, LANDING_LOCK_HEARTBEAT_MS)
        const releaseAll = () => {
            for (const blocoId of held.current) void landingEditorApi.unlock({ blocoId, clientId }).catch(() => undefined)
            held.current.clear()
        }
        window.addEventListener("pagehide", releaseAll)
        return () => {
            clearInterval(timer)
            window.removeEventListener("pagehide", releaseAll)
            releaseAll()
        }
    }, [enabled, clientId, refreshLocks])

    // Presença, avisos de trava e client events.
    useEffect(() => {
        if (!enabled || !isRealtimeAvailable()) return
        const channel = acquireChannel(LANDING_EDITOR_CHANNEL)
        channelRef.current = channel
        const syncMembers = () => {
            const list = new Map<string, LandingPresenceMember>()
            channel.members?.each((member) => list.set(member.id, parseMember(member)))
            membersRef.current = list
            setMembers([...list.values()])
            setMe(channel.members?.me?.id ?? null)
        }
        const onRemoved = (member: { id: string }) => {
            syncMembers()
            setCursors((previous) => {
                const next = new Map(previous)
                next.delete(member.id)
                return next
            })
            setSelections((previous) => {
                const next = new Map(previous)
                next.delete(member.id)
                return next
            })
            refreshLocks()
        }
        const onCursor = (data: unknown, metadata?: { user_id?: string }) => {
            const parsed = landingCursorEventSchema.safeParse(data)
            const member = metadata?.user_id ? membersRef.current.get(metadata.user_id) : undefined
            if (!parsed.success || !member) return
            setCursors((previous) => new Map(previous).set(member.id, { member, ...parsed.data, at: Date.now() }))
        }
        const onSelection = (data: unknown, metadata?: { user_id?: string }) => {
            const parsed = landingSelectionEventSchema.safeParse(data)
            const member = metadata?.user_id ? membersRef.current.get(metadata.user_id) : undefined
            if (!parsed.success || !member) return
            setSelections((previous) => new Map(previous).set(member.id, { member, ...parsed.data }))
        }
        const handlers: [string, (data: never, metadata?: never) => void][] = [
            ["pusher:subscription_succeeded", syncMembers as never],
            ["pusher:member_added", syncMembers as never],
            ["pusher:member_removed", onRemoved as never],
            [LANDING_EDITOR_EVENTS.locks, refreshLocks as never],
            [LANDING_CLIENT_EVENTS.cursor, onCursor as never],
            [LANDING_CLIENT_EVENTS.selection, onSelection as never],
        ]
        for (const [event, handler] of handlers) channel.bind(event, handler)
        syncMembers()
        const sweep = setInterval(() => {
            setCursors((previous) => {
                const fresh = [...previous].filter(([, cursor]) => Date.now() - cursor.at < CURSOR_STALE_MS)
                return fresh.length === previous.size ? previous : new Map(fresh)
            })
        }, 5000)
        return () => {
            clearInterval(sweep)
            for (const [event, handler] of handlers) channel.unbind(event, handler)
            channelRef.current = null
            releaseChannel(LANDING_EDITOR_CHANNEL)
        }
    }, [enabled, refreshLocks])

    const lock = useCallback(
        async (blocoId: string) => {
            if (!enabled) return false
            interacted.current = true
            try {
                setLocks(await landingEditorApi.lock({ blocoId, clientId }))
                held.current.add(blocoId)
                return true
            } catch (error) {
                toast.warning(apiErrorMessage(error, "Não foi possível começar a editar este elemento."))
                refreshLocks()
                return false
            }
        },
        [enabled, clientId, refreshLocks],
    )

    const unlock = useCallback(
        (blocoId: string) => {
            if (!held.current.delete(blocoId)) return
            setLocks((previous) => previous.filter((item) => !(item.blocoId === blocoId && item.clientId === clientId)))
            void landingEditorApi.unlock({ blocoId, clientId }).catch(() => undefined)
        },
        [clientId],
    )

    const send = useCallback((event: string, data: unknown) => {
        try {
            channelRef.current?.trigger?.(event, data)
        } catch {
            // Client events desligados no servidor: a presença segue sem cursores.
        }
    }, [])

    const sendCursor = useCallback(
        (x: number, y: number, modo: LandingDevice) => {
            const payload = { x: Math.round(x), y: Math.round(y), modo }
            const wait = LANDING_CLIENT_EVENT_INTERVAL_MS - (Date.now() - lastSent.current)
            if (pendingCursor.current) clearTimeout(pendingCursor.current)
            if (wait <= 0) {
                lastSent.current = Date.now()
                send(LANDING_CLIENT_EVENTS.cursor, payload)
            } else
                pendingCursor.current = setTimeout(() => {
                    lastSent.current = Date.now()
                    send(LANDING_CLIENT_EVENTS.cursor, payload)
                }, wait)
        },
        [send],
    )

    const sendSelection = useCallback((blocoId: string | null, secaoId: string | null) => send(LANDING_CLIENT_EVENTS.selection, { blocoId, secaoId }), [send])

    const others = (list: Map<string, LandingRemoteCursor | LandingRemoteSelection>) => [...list.values()].filter((item) => item.member.id !== me) as never[]

    return {
        clientId,
        locks,
        otherLock: (blockId) => locks.find((item) => item.blocoId === blockId && item.clientId !== clientId) ?? null,
        lock,
        unlock,
        touch: () => {
            interacted.current = true
        },
        members,
        me,
        cursors: others(cursors),
        selections: others(selections),
        sendCursor,
        sendSelection,
        refreshLocks,
    }
}
