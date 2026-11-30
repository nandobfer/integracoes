import { type ComponentType } from "react";
import type { LucideIcon } from "lucide-react";
import type { IntegrationEditorFormProps } from "../../../../../react/adapter";
import { type TabAliases } from "../../../../../react/central/tabs/useIntegrationTab";
/** Props das abas extras do hub (ex.: as abas de agentes do app). */
export interface AiHubTabProps {
    /** Avisa o hub de que a aba tem alterações não salvas (trocar de aba pede descarte). */
    onDirtyChange: (dirty: boolean) => void;
}
/**
 * Aba do hub "Agentes", declarada pelo app (uma aba por agente próprio). A aba é renderizada DENTRO do `<form>` do hub:
 * não use `<form>` próprio (formulário aninhado é HTML inválido e o navegador faz o envio nativo, recarregando a
 * página sem gravar; MON-4). Salvar é um botão `type="button"` que chama o `handleSubmit` do formulário da aba.
 */
export interface AiHubTab {
    id: string;
    label: string;
    icon: LucideIcon;
    component: ComponentType<AiHubTabProps>;
}
/**
 * Id da antiga aba Provedores do hub (antes da OPE-230). `?aba=provedores` em `/integracoes/ia` leva à integração
 * "Provedores de IA" (decisão D2 do dono).
 */
export declare const AI_PROVIDERS_TAB_ID = "provedores";
export interface AiHubOptions {
    tabs?: readonly AiHubTab[];
    /** Links antigos de abas (`?aba=`) que abrem outra aba (com `?secao=` opcional). */
    aliases?: TabAliases<string>;
    /** Efeitos do app enquanto o hub está aberto (ex.: tempo real das próprias abas). */
    useHubEffects?: () => void;
}
/**
 * Página "Agentes" (OPE-230): uma aba por agente/feature do app (a primeira é a padrão) e o atalho para
 * "Provedores de IA", onde ficam os provedores, as chaves e o consumo. Links antigos de abas abrem a atual
 * (`aliases`); `?aba=provedores` leva aos provedores. Trocar de aba com alterações pede descarte.
 */
export declare function AiEditorForm({ def, data, dirty, onSave, onUndo, tabs, aliases, useHubEffects }: IntegrationEditorFormProps & AiHubOptions): import("react").JSX.Element;
