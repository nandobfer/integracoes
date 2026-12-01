"use client"

import { INTEGRATION_UNTESTED_MESSAGE } from "../../core/dto"
import { TableAction } from "../list/TableAction"

interface IntegrationRowActionsProps {
    onTest: () => void
    onDebug: () => void
    size?: "default" | "sm"
    /** Pode testar a conexão (padrão: sim). */
    canTest?: boolean
    /** Pode ver os logs de debug (padrão: sim). */
    canLogs?: boolean
    /** A integração tem teste de conexão (padrão: sim). Sem teste, o botão fica desabilitado com o motivo. */
    testable?: boolean
}

/**
 * "Testar conexão" e "Debug" de uma integração (lista de `/integracoes` e submenu da sidebar). O debug
 * é sempre ativo: o botão de logs está sempre disponível.
 */
export function IntegrationRowActions({ onTest, onDebug, size, canTest = true, canLogs = true, testable = true }: IntegrationRowActionsProps) {
    if (!canTest && !canLogs) return null
    return (
        <div className="flex shrink-0 items-center gap-1">
            {canTest && <TableAction type="test" onClick={onTest} size={size} disabled={!testable} disabledReason={testable ? undefined : INTEGRATION_UNTESTED_MESSAGE} />}
            {canLogs && <TableAction type="debug" onClick={onDebug} size={size} />}
        </div>
    )
}
