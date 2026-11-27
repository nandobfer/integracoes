import { TokenBreakdown, TokenDetails } from './types.js';

/**
 * Tokens separados de um passo a partir do `usage` da SDK `ai` v7 (módulo PURO, OPE-203; fonte única de todo o
 * consumo desde a OPE-205, com `tokensFromOpencode` para o OpenCode de sessão):
 * `inputTokenDetails.{noCacheTokens, cacheReadTokens, cacheWriteTokens}` e `outputTokenDetails.{textTokens, reasoningTokens}`.
 * Campo que o provedor não informa fica `null` (nunca zero).
 */
interface SdkStepUsage {
    inputTokens?: number | undefined;
    outputTokens?: number | undefined;
    inputTokenDetails?: {
        noCacheTokens?: number | undefined;
        cacheReadTokens?: number | undefined;
        cacheWriteTokens?: number | undefined;
    };
    outputTokenDetails?: {
        textTokens?: number | undefined;
        reasoningTokens?: number | undefined;
    };
}
declare function tokensFromUsage(usage: SdkStepUsage | null | undefined): TokenBreakdown;
/** Tokens de um passo do OpenCode de sessão (`session.step.ended`, OPE-205). */
interface OpencodeStepTokens {
    /** Entrada SEM cache (o OpenCode 2.x separa o cache em `cache.read/write`). */
    input: number;
    /** Saída visível (sem o raciocínio). */
    output: number;
    reasoning: number;
    /** `null`/ausente = o evento não trouxe `tokens.cache` (não informado). */
    cacheRead?: number | null;
    cacheWrite?: number | null;
}
/**
 * Tokens separados de um passo do OpenCode de sessão, no mesmo formato da SDK (OPE-205): a entrada total só é
 * conhecida quando o cache vem informado; a saída total soma o raciocínio (convenção do `TokenDetails`). O cache
 * só vale com lido E escrito informados: com um deles faltando, os dois ficam não informados, porque `inputTokens`
 * do OpenCode é só a entrada sem cache e a entrada total não seria conhecida.
 */
declare function tokensFromOpencode(tokens: OpencodeStepTokens): TokenBreakdown;
declare function tokenDetailsOf(tokens: TokenBreakdown): TokenDetails;

export { type OpencodeStepTokens, type SdkStepUsage, tokenDetailsOf, tokensFromOpencode, tokensFromUsage };
