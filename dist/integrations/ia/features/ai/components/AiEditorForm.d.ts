import { type ComponentType } from "react";
import { type LucideIcon } from "lucide-react";
import type { IntegrationEditorFormProps } from "../../../../../react/adapter";
import { type TabAliases } from "../../../../../react/central/tabs/useIntegrationTab";
/** Props das abas extras do hub (ex.: as abas de agentes do app). */
export interface AiHubTabProps {
    /** Avisa o hub de que a aba tem alterações não salvas (trocar de aba pede descarte). */
    onDirtyChange: (dirty: boolean) => void;
}
/** Aba extra do hub "Inteligência Artificial", declarada pelo app (ex.: uma aba por agente próprio). */
export interface AiHubTab {
    id: string;
    label: string;
    icon: LucideIcon;
    component: ComponentType<AiHubTabProps>;
}
export declare const AI_PROVIDERS_TAB_ID = "provedores";
export interface AiHubOptions {
    tabs?: readonly AiHubTab[];
    /** Links antigos de abas (`?aba=`) que abrem outra aba (com `?secao=` opcional). */
    aliases?: TabAliases<string>;
    /** Efeitos do app enquanto o hub está aberto (ex.: tempo real das próprias abas). */
    useHubEffects?: () => void;
}
/**
 * Página "Inteligência Artificial": aba Provedores (lista dos provedores, provedores customizados e
 * as opções gerais do hub) e as abas extras do app. Links antigos de abas abrem a atual (`aliases`).
 * Trocar de aba com alterações pede descarte.
 */
export declare function AiEditorForm({ def, data, draft, setDraft, dirty, pending, onSave, onUndo, tabs, aliases, useHubEffects }: IntegrationEditorFormProps & AiHubOptions): import("react").JSX.Element;
