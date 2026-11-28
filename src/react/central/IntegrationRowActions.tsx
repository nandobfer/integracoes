"use client"

import { TableAction } from "../list/TableAction"

interface IntegrationRowActionsProps {
    onTest: () => void
    onDebug: () => void
    size?: "default" | "sm"
}

/**
 * "Testar conexão" e "Debug" de uma integração (lista de `/integracoes` e submenu da sidebar). O debug
 * é sempre ativo: o botão de logs está sempre disponível.
 */
export function IntegrationRowActions({ onTest, onDebug, size }: IntegrationRowActionsProps) {
    return (
        <div className="flex shrink-0 items-center gap-1">
            <TableAction type="test" onClick={onTest} size={size} />
            <TableAction type="debug" onClick={onDebug} size={size} />
        </div>
    )
}
