import type { AiApiKeyProviderId } from "../api-keys";
interface ProviderUsageCardProps {
    /** Provedor consultado: `opencode` ou um dos provedores diretos (Gemini, Anthropic, OpenAI, DeepSeek, OpenCode Go). */
    provider: string;
    title: string;
    description: string;
    firstColumnLabel: string;
    emptyTitle: string;
    /** Provedores que não informam custo mostram só tokens (sem a coluna Custo). */
    showCost?: boolean;
    /** Painel prospectivo: informa desde quando há medição. */
    showCoverage?: boolean;
    /** Provedor com chaveiro (OPE-155): mostra o filtro "Chave de API". */
    keyFilter?: AiApiKeyProviderId;
    /** A aba já mostra a barra de filtros acima do card (compartilhada com outro card): não repete aqui. */
    hideFilters?: boolean;
}
/**
 * Painel de consumo de um provedor: filtro de período na URL (padrão Último mês), tabela por
 * recurso com o total e notas de cobertura. Métricas ausentes aparecem como `—`; totais parciais
 * são sinalizados, nunca apresentados como medição completa.
 */
export declare function ProviderUsageCard({ provider, title, description, firstColumnLabel, emptyTitle, showCost, showCoverage, keyFilter, hideFilters }: ProviderUsageCardProps): import("react").JSX.Element;
export {};
