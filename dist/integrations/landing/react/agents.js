"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { LayoutTemplate, Sparkles } from "lucide-react";
import { AiAgentSettingsTab } from "../../ia/features/ai/components/AiAgentSettingsTab.js";
import { LANDING_AI_AGENTS } from "../editor-contract.js";
/**
 * Abas dos agentes da página de apresentação em Integrações › Agentes: ligar, provedor e modelo (com reservas),
 * amostragem e instruções extras. Lidas e gravadas pelas rotas `landing-agents/:tipo` (auditadas pelo core de IA), pela
 * aba genérica `AiAgentSettingsTab`.
 */
function AgentTab({ kind, onDirtyChange }) {
    return (_jsx(AiAgentSettingsTab, { agent: LANDING_AI_AGENTS[kind], path: `/integrations/landing-agents/${kind}`, queryKey: ["landing-agents", kind], idPrefix: `landing-${kind}`, availableText: "Dispon\u00EDvel no editor da p\u00E1gina de apresenta\u00E7\u00E3o.", generationDescription: "O formato da resposta e as regras do editor (tokens, sanitiza\u00E7\u00E3o, campos obrigat\u00F3rios) s\u00E3o acrescentados sozinhos.", onDirtyChange: onDirtyChange }));
}
const BlockDesignerTab = (props) => _jsx(AgentTab, { ...props, kind: "bloco" });
const PageDesignerTab = (props) => _jsx(AgentTab, { ...props, kind: "pagina" });
/** Abas do hub "Agentes" para os dois agentes da página de apresentação. */
export function landingAiAgentTabs() {
    return [
        { id: "designer-de-bloco", label: LANDING_AI_AGENTS.bloco.label, icon: Sparkles, component: BlockDesignerTab },
        { id: "designer-da-pagina", label: LANDING_AI_AGENTS.pagina.label, icon: LayoutTemplate, component: PageDesignerTab },
    ];
}
