"use client"

import type { CSSProperties } from "react"
import { MousePointer2 } from "lucide-react"
import { useLandingEditor } from "./controller"
import type { LandingPresenceMember } from "./collaboration"
import type { FrameRects } from "./frame-geometry"

/** Presença no editor: avatares na barra e, dentro da prévia, as travas, as seleções e os cursores dos outros. */

export const memberColor = (member: Pick<LandingPresenceMember, "cor">): string => `var(--${member.cor})`

const initials = (name: string) =>
    name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]!.toUpperCase())
        .join("")

/** Avatares de quem está no editor (você por último), com o modo da prévia de cada um quando há cursor. */
export function PresenceAvatars() {
    const editor = useLandingEditor()
    const { members, me, cursors } = editor.collab
    if (!editor.canEdit || members.length === 0) return null
    const others = members.filter((member) => member.id !== me)
    const label = others.length ? `No editor: ${others.map((member) => member.nome).join(", ")} e você` : "Só você no editor"
    return (
        <div className="flex items-center -space-x-1.5" role="group" aria-label={label} title={label}>
            {others.slice(0, 5).map((member) => {
                const cursor = cursors.find((item) => item.member.id === member.id)
                const mode = cursor ? (cursor.modo === "desktop" ? "Desktop" : "Celular") : null
                return (
                    <span key={member.id} className="relative inline-flex size-7 items-center justify-center rounded-full border-2 border-card text-[10px] font-semibold text-background" style={{ backgroundColor: memberColor(member) }} title={mode ? `${member.nome} · ${mode}` : member.nome}>
                        {initials(member.nome)}
                    </span>
                )
            })}
            {others.length > 5 && <span className="inline-flex size-7 items-center justify-center rounded-full border-2 border-card bg-muted text-[10px] font-semibold">+{others.length - 5}</span>}
        </div>
    )
}

/** Dentro da prévia: travas e seleções dos outros (contorno na cor da pessoa) e os cursores no mesmo modo. */
export function RemoteLayer({ rects, scale }: { rects: FrameRects; scale: number }) {
    const editor = useLandingEditor()
    if (!editor.canEdit) return null
    const border = 2 / scale
    const font = 11 / scale
    const memberById = new Map(editor.collab.members.map((member) => [member.id, member]))
    const tag = (text: string, color: string, left: number, top: number): CSSProperties => ({ position: "absolute", left, top: Math.max(0, top - font * 1.9), backgroundColor: color, fontSize: font, lineHeight: 1.6, pointerEvents: "none" })
    return (
        <div data-landing-ui className="pointer-events-none" style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0, zIndex: 2147482999 }}>
            {editor.collab.locks
                .filter((lock) => lock.clientId !== editor.collab.clientId)
                .map((lock) => {
                    const rect = rects.blocks.get(lock.blocoId)
                    if (!rect) return null
                    const member = memberById.get(lock.dono)
                    const color = member ? memberColor(member) : "var(--muted-foreground)"
                    const text = lock.motivo === "ia" ? `IA trabalhando · pedido de ${lock.donoNome ?? "outra pessoa"}` : `${lock.donoNome ?? "Outra pessoa"} está editando`
                    return (
                        <div key={lock.blocoId} data-landing-ui data-testid="landing-remote-lock">
                            <div style={{ position: "absolute", left: rect.left - 3, top: rect.top - 3, width: rect.width + 6, height: rect.height + 6, border: `${border}px solid ${color}`, borderRadius: 2, backgroundColor: "color-mix(in oklab, var(--background) 35%, transparent)" }} />
                            <span className="whitespace-nowrap rounded-sm px-1.5 font-sans font-medium text-background" style={tag(text, color, rect.left, rect.top)}>
                                {text}
                            </span>
                        </div>
                    )
                })}
            {editor.collab.selections.map((selection) => {
                const rect = selection.blocoId ? rects.blocks.get(selection.blocoId) : selection.secaoId ? rects.sections.get(selection.secaoId) : undefined
                if (!rect || (selection.blocoId && editor.collab.locks.some((lock) => lock.blocoId === selection.blocoId))) return null
                const color = memberColor(selection.member)
                return <div key={selection.member.id} data-landing-ui style={{ position: "absolute", left: rect.left - 2, top: rect.top - 2, width: rect.width + 4, height: rect.height + 4, border: `${border}px dashed ${color}`, borderRadius: 2 }} />
            })}
            {editor.collab.cursors
                .filter((cursor) => cursor.modo === editor.device)
                .map((cursor) => (
                    <div key={cursor.member.id} data-landing-ui data-testid="landing-remote-cursor" style={{ position: "absolute", left: cursor.x, top: cursor.y, color: memberColor(cursor.member), transition: "left 90ms linear, top 90ms linear" }} className="motion-reduce:transition-none">
                        <MousePointer2 aria-hidden style={{ width: 18 / scale, height: 18 / scale, fill: "currentColor" }} />
                        <span className="whitespace-nowrap rounded-sm px-1.5 font-sans font-medium text-background" style={{ position: "absolute", left: 14 / scale, top: 14 / scale, backgroundColor: memberColor(cursor.member), fontSize: font, lineHeight: 1.6 }}>
                            {cursor.member.nome}
                        </span>
                    </div>
                ))}
        </div>
    )
}
