import { type ComponentType } from "react";
import { type LucideIcon } from "lucide-react";
import type { IntegrationEditorFormProps } from "../../adapter";
/** Aba extra da integração Crons declarada pelo app (ex.: Jobs e Observações do Agente Opex). */
export interface CronsExtraTab {
    id: string;
    label: string;
    icon: LucideIcon;
    component: ComponentType;
}
/**
 * Página da integração Crons em abas: **Geral** (agendador, URL interna, secret e documentação),
 * **Rotinas** (lista das rotinas agendadas, com busca) e as abas extras do app (`extraTabs`).
 * Trocar de aba com alterações pede descarte.
 */
export declare function CronsEditorForm({ def, data, draft, setDraft, dirty, pending, onSave, onUndo, onExplore, readOnly, capabilities, extraTabs }: IntegrationEditorFormProps & {
    extraTabs?: readonly CronsExtraTab[];
}): import("react").JSX.Element;
