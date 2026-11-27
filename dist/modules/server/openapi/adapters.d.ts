/**
 * Explorador: URL base das chamadas e cabeçalhos de autenticação montados SEMPRE no servidor, com
 * as credenciais da integração (`explorer` da parte de servidor do adaptador). O navegador nunca
 * recebe nenhum valor — só o resumo `authLabel` da definição.
 */
interface ResolvedExplorerTarget {
    /** URL base das execuções (sem barra final), ou `null` para seguir a especificação. */
    baseUrl: string | null;
    /** Cabeçalhos a injetar; vazio sem adaptador ou sem credencial. */
    authHeaders: Record<string, string>;
    /** Há adaptador declarado. */
    hasAdapter: boolean;
    /** Adaptador com todas as credenciais. */
    authReady: boolean;
    /** O `Authorization` do explorador é repassado (adaptador sem credencial própria). */
    clientAuthorization: boolean;
}
declare function resolveExplorerTarget(id: string, values: Record<string, unknown>): Promise<ResolvedExplorerTarget>;

export { type ResolvedExplorerTarget, resolveExplorerTarget };
