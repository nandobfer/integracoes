import { type ComponentType } from "react";
import { type LucideIcon } from "lucide-react";
import type { IntegrationEditorFormProps } from "../../../../../react/adapter";
import { type AiProviderId } from "../../../ai/providers";
/** Aba extra da página de um provedor, declarada pelo app (ex.: Controles e Contas do OpenCode no Opex). */
export interface AiProviderExtraTab {
    id: string;
    label: string;
    icon: LucideIcon;
    component: ComponentType<{
        dirty: boolean;
    }>;
    /** Onde a aba entra: antes de Modelos ou antes de Consumo (padrão). */
    position?: "beforeModels" | "beforeUsage";
}
export interface AiProviderPageOptions {
    /** Abas extras por provedor. */
    providerTabs?: Partial<Record<Exclude<AiProviderId, `custom-${string}`>, readonly AiProviderExtraTab[]>>;
}
/**
 * Página de um provedor de IA em abas: Configuração (campos, segredos, Chaves de API e ações),
 * Modelos (lista do provedor), as abas extras do app e Consumo (uso medido). O OpenCode tem o painel
 * por origem e o JEV o painel por feature; os provedores diretos mostram tokens (e o custo, quando o
 * provedor informa); OpenCode Go e Command Code mostram também a assinatura. Trocar de aba com
 * alterações pede descarte.
 */
export declare function AiProviderEditorForm({ def, data, draft, setDraft, dirty, pending, onSave, onUndo, readOnly, capabilities, providerTabs }: IntegrationEditorFormProps & AiProviderPageOptions): import("react").JSX.Element;
