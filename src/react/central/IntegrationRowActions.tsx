"use client"

import { TableAction } from "../list/TableAction"

interface IntegrationRowActionsProps {
    onTest: () => void
    onDebug: () => void
    size?: "default" | "sm"
    /** Pode testar a conexão (padrão: sim). */
    canTest?: boolean
    /** Pode ver os logs de debug (padrão: sim). */
    canLogs?: boolean
}

/**
 * "Testar conexão" e "Debug" de uma integração (lista de `/integracoes` e submenu da sidebar). O debug
 * é sempre ativo: o botão de logs está sempre disponível.
 */
export function IntegrationRowActions({ onTest, onDebug, size, canTest = true, canLogs = true }: IntegrationRowActionsProps) {
    if (!canTest && !canLogs) return null
    return (
        <div className="flex shrink-0 items-center gap-1">
            {canTest && <TableAction type="test" onClick={onTest} size={size} />}
            {canLogs && <TableAction type="debug" onClick={onDebug} size={size} />}
        </div>
    )
}
