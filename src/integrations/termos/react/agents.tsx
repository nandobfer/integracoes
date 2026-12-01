"use client"

import { ScrollText } from "lucide-react"
import type { AiHubTab, AiHubTabProps } from "../../ia/features/ai/components/AiEditorForm"
import { AiAgentSettingsTab } from "../../ia/features/ai/components/AiAgentSettingsTab"
import { LEGAL_AI_AGENT } from "../ai-contract"

/**
 * Aba do Redator de termos em Integrações › Agentes (MON-13): ligar, provedor e modelo (com reservas), amostragem e
 * instruções extras, pela rota `termos-agentes/redator` (auditada pelo core de IA). O agente vem desligado.
 */

function LegalAiAgentTab({ onDirtyChange }: AiHubTabProps) {
    return (
        <AiAgentSettingsTab
            agent={LEGAL_AI_AGENT}
            path="/integrations/termos-agentes/redator"
            queryKey={["termos-agentes", "redator"]}
            idPrefix="termos-redator"
            availableText="Disponível no botão “Construir com IA” de Termos e privacidade."
            generationDescription="O papel, os limites (nunca inventar dados do site, nunca publicar), os temas da entrevista e o formato da resposta são acrescentados sozinhos."
            instructionsPlaceholder="Ex.: o site é de uma empresa de consultoria; prefira frases curtas."
            onDirtyChange={onDirtyChange}
        />
    )
}

/** Aba do hub "Agentes" para o Redator de termos (id `redator-de-termos`). */
export function termosAiAgentTabs(): AiHubTab[] {
    return [{ id: "redator-de-termos", label: LEGAL_AI_AGENT.label, icon: ScrollText, component: LegalAiAgentTab }]
}
