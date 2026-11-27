const num = (value) => (typeof value === "number" && Number.isFinite(value) ? Math.max(0, value) : null);
export function tokensFromUsage(usage) {
    return {
        input: num(usage?.inputTokens),
        noCache: num(usage?.inputTokenDetails?.noCacheTokens),
        cacheRead: num(usage?.inputTokenDetails?.cacheReadTokens),
        cacheWrite: num(usage?.inputTokenDetails?.cacheWriteTokens),
        output: num(usage?.outputTokens),
        reasoning: num(usage?.outputTokenDetails?.reasoningTokens),
    };
}
/**
 * Tokens separados de um passo do OpenCode de sessão, no mesmo formato da SDK (OPE-205): a entrada total só é
 * conhecida quando o cache vem informado; a saída total soma o raciocínio (convenção do `TokenDetails`). O cache
 * só vale com lido E escrito informados: com um deles faltando, os dois ficam não informados, porque `inputTokens`
 * do OpenCode é só a entrada sem cache e a entrada total não seria conhecida.
 */
export function tokensFromOpencode(tokens) {
    const noCache = num(tokens.input);
    const read = num(tokens.cacheRead);
    const write = num(tokens.cacheWrite);
    const cacheComplete = read !== null && write !== null;
    const cacheRead = cacheComplete ? read : null;
    const cacheWrite = cacheComplete ? write : null;
    const output = num(tokens.output);
    const reasoning = num(tokens.reasoning);
    return {
        input: noCache !== null && cacheRead !== null && cacheWrite !== null ? noCache + cacheRead + cacheWrite : null,
        noCache,
        cacheRead,
        cacheWrite,
        output: output !== null ? output + (reasoning ?? 0) : null,
        reasoning,
    };
}
export function tokenDetailsOf(tokens) {
    return { noCache: tokens.noCache, cacheRead: tokens.cacheRead, cacheWrite: tokens.cacheWrite, output: tokens.output, reasoning: tokens.reasoning };
}
