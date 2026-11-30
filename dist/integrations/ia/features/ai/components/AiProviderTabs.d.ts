import { type AiProviderId, type AiProviderStatusDto } from "../../../ai/providers";
/** Rótulo do provedor customizado salvo numa configuração depois de excluído (OPE-230, D4). */
export declare const REMOVED_AI_PROVIDER_LABEL = "Provedor removido";
export interface AiProviderExtraOption {
    value: string;
    label: string;
    tooltip?: string;
    /** Antes (ex.: "Mesmo do agente") ou depois dos provedores (padrão: antes). */
    position?: "start" | "end";
}
interface AiProviderTabsProps {
    id: string;
    providers: readonly AiProviderStatusDto[];
    /** Provedores oferecidos, na ordem exibida. */
    allowed: readonly AiProviderId[];
    value: string | null;
    onChange: (next: string) => void;
    /** Opções que não são provedores do Opex (ex.: "Local", "Desligado"), sempre habilitadas. */
    extraOptions?: readonly AiProviderExtraOption[];
    /** Mostrado no lugar das abas quando nenhum provedor permitido está conectado e não há opção extra. */
    emptyText?: string;
    disabled?: boolean;
}
/**
 * Seletor de provedor das features de IA: só os conectados podem ser escolhidos (os demais ficam
 * desabilitados com "X: não conectado"). Compartilhado por `/integracoes/ia`, Agente Opex, Agente
 * Mentor e a aba Provedores do Engramind. Um provedor customizado salvo que já foi excluído aparece como
 * "Provedor removido" (desabilitado e marcado), com o aviso para trocar (decisão D4 da OPE-230).
 */
export declare function AiProviderTabs({ id, providers, allowed, value, onChange, extraOptions, emptyText, disabled }: AiProviderTabsProps): import("react").JSX.Element;
export {};
