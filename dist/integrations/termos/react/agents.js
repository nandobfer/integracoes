"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { ScrollText } from "lucide-react";
import { AiAgentSettingsTab } from "../../ia/features/ai/components/AiAgentSettingsTab.js";
import { LEGAL_AI_AGENT } from "../ai-contract.js";
/**
 * Aba do Redator de termos em Integrações › Agentes (MON-13): ligar, provedor e modelo (com reservas), amostragem e
 * instruções extras, pela rota `termos-agentes/redator` (auditada pelo core de IA). O agente vem desligado.
 */
function LegalAiAgentTab({ onDirtyChange }) {
    return (_jsx(AiAgentSettingsTab, { agent: LEGAL_AI_AGENT, path: "/integrations/termos-agentes/redator", queryKey: ["termos-agentes", "redator"], idPrefix: "termos-redator", availableText: "Dispon\u00EDvel no bot\u00E3o \u201CConstruir com IA\u201D de Termos e privacidade.", generationDescription: "O papel, os limites (nunca inventar dados do site, nunca publicar), os temas da entrevista e o formato da resposta s\u00E3o acrescentados sozinhos.", instructionsPlaceholder: "Ex.: o site \u00E9 de uma empresa de consultoria; prefira frases curtas.", onDirtyChange: onDirtyChange }));
}
/** Aba do hub "Agentes" para o Redator de termos (id `redator-de-termos`). */
export function termosAiAgentTabs() {
    return [{ id: "redator-de-termos", label: LEGAL_AI_AGENT.label, icon: ScrollText, component: LegalAiAgentTab }];
}
