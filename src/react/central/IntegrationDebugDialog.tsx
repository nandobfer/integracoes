"use client"

import { DialogClose, DialogDescription, DialogTitle } from "../ui/dialog"
import type { IntegrationId } from "../../index"
import { useIntegrationName } from "../hooks/useIntegrations"
import { DebugConsoleCloseButton } from "./DebugConsoleCloseButton"
import { DebugLogsDialog } from "./DebugLogsDialog"
import { IntegrationDebugConsole } from "./IntegrationDebugConsole"

interface IntegrationDebugDialogProps {
    integrationId: IntegrationId | null
    onOpenChange: (open: boolean) => void
}

/**
 * Barra: título à esquerda; "Tempo real" → Testar → Atualizar → Fechar à direita, no mesmo
 * alinhamento (modal compartilhado `DebugLogsDialog`). Sem Maximizar (só no formulário da integração).
 */
export function IntegrationDebugDialog({ integrationId, onOpenChange }: IntegrationDebugDialogProps) {
    return (
        <DebugLogsDialog openKey={integrationId} onOpenChange={onOpenChange}>
            {integrationId && (
                <IntegrationDebugConsole
                    integrationId={integrationId}
                    consoleClassName="h-[60vh]"
                    title={<IntegrationDebugTitle integrationId={integrationId} />}
                    description={<DialogDescription>Chamadas, eventos e etapas da integração, iguais aos do console do servidor.</DialogDescription>}
                    actions={
                        <DialogClose asChild>
                            <DebugConsoleCloseButton />
                        </DialogClose>
                    }
                />
            )}
        </DebugLogsDialog>
    )
}

function IntegrationDebugTitle({ integrationId }: { integrationId: IntegrationId }) {
    return <DialogTitle>Logs — {useIntegrationName(integrationId)}</DialogTitle>
}
