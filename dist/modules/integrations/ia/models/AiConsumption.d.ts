import { Model } from 'mongoose';
import { TokenDetails, ListCost } from '../ai/pricing/types.js';

/**
 * Consumo de IA dO Opex, uma linha por **etapa/geração** (prospectivo). É a fonte do painel de
 * consumo da página de cada provedor — separado dos acumuladores das features (`ai_usage_logs`),
 * das mesas (`agentic_workbenches.usage` + `time_logs`) e dos refinamentos (`task_refinements.usage`),
 * para nunca somar duas vezes o mesmo gasto.
 *
 * `dedupKey` é a identidade estável da medição (ex.: `session:{origem}:{execução}:{stepId}` ou
 * `stream:{uuid}`): uma reconexão que reenvie o mesmo passo não duplica o registro. Métricas
 * ausentes ficam `null` (desconhecidas), nunca zero.
 */
interface IAiConsumption {
    dedupKey: string;
    /** Provedor medido (`opencode`, provedores diretos e `opencode-go`). */
    provider: string;
    /** Origem do uso: id da feature de IA, `refinement` (refinar tarefa) ou `agentic` (mesas). */
    origin: string;
    /** Referência do que foi processado (ex.: id da tarefa), quando houver. */
    subject: string | null;
    model: string;
    inputTokens: number | null;
    outputTokens: number | null;
    totalTokens: number | null;
    costUsd: number | null;
    /** Chave de API do provedor direto usada (OPE-155). Ausente/`null` = sem chave identificada (histórico ou OpenCode). */
    apiKeyId?: string | null;
    /** Detalhe da cobrança informado pelo OpenCode Go (`costUsd` = cobrado + cota); `null` nos demais. */
    billing?: {
        source: string | null;
        allowanceUsd: number | null;
        listCostUsd: number | null;
    } | null;
    /**
     * Tokens separados do passo (OPE-203; todas as origens desde a OPE-205): sem cache, cache lido, cache escrito,
     * saída e raciocínio. Campo `null` = o provedor não informou (nunca zero); documento ausente = histórico.
     */
    tokenDetails?: TokenDetails | null;
    /**
     * Custo de tabela do passo com a origem e o preço congelados (OPE-203). Ausente = ainda não calculado (o
     * histórico recebe a estimativa na primeira leitura, `estimated: true`).
     */
    listCost?: ListCost | null;
    createdAt: Date;
}
declare const AiConsumption: Model<IAiConsumption>;

export { AiConsumption, type IAiConsumption };
