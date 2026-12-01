"use client"

import { LayoutTemplate, Sparkles } from "lucide-react"
import type { AiHubTab, AiHubTabProps } from "../../ia/features/ai/components/AiEditorForm"
import { AiAgentSettingsTab } from "../../ia/features/ai/components/AiAgentSettingsTab"
import { LANDING_AI_AGENTS, type LandingAiAgentKind } from "../editor-contract"

/**
 * Abas dos agentes da página de apresentação em Integrações › Agentes: ligar, provedor e modelo (com reservas),
 * amostragem e instruções extras. Lidas e gravadas pelas rotas `landing-agents/:tipo` (auditadas pelo core de IA), pela
 * aba genérica `AiAgentSettingsTab`.
 */

function AgentTab({ kind, onDirtyChange }: AiHubTabProps & { kind: LandingAiAgentKind }) {
    return (
        <AiAgentSettingsTab
            agent={LANDING_AI_AGENTS[kind]}
            path={`/integrations/landing-agents/${kind}`}
            queryKey={["landing-agents", kind]}
            idPrefix={`landing-${kind}`}
            availableText="Disponível no editor da página de apresentação."
            generationDescription="O formato da resposta e as regras do editor (tokens, sanitização, campos obrigatórios) são acrescentados sozinhos."
            onDirtyChange={onDirtyChange}
        />
    )
}

const BlockDesignerTab = (props: AiHubTabProps) => <AgentTab {...props} kind="bloco" />
const PageDesignerTab = (props: AiHubTabProps) => <AgentTab {...props} kind="pagina" />

/** Abas do hub "Agentes" para os dois agentes da página de apresentação. */
export function landingAiAgentTabs(): AiHubTab[] {
    return [
        { id: "designer-de-bloco", label: LANDING_AI_AGENTS.bloco.label, icon: Sparkles, component: BlockDesignerTab },
        { id: "designer-da-pagina", label: LANDING_AI_AGENTS.pagina.label, icon: LayoutTemplate, component: PageDesignerTab },
    ]
}
