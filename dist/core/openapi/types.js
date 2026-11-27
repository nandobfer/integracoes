/**
 * Modelo normalizado de uma especificação OpenAPI 3.x para o explorador das integrações.
 *
 * O servidor baixa e normaliza a especificação (`parser.ts`); o cliente só recebe este modelo.
 * `$ref` para `#/components/schemas/*` vira um nó `{ ref }` resolvido sob demanda em `schemas`,
 * o que torna ciclos inofensivos (a árvore expande um nível por vez).
 */
export const HTTP_METHODS = ["get", "post", "put", "patch", "delete", "head", "options"];
/** Métodos que podem alterar dados: pedem confirmação e geram auditoria. */
export const MUTATING_METHODS = ["post", "put", "patch", "delete"];
export function isMutatingMethod(method) {
    return MUTATING_METHODS.includes(method);
}
/** Tag das operações sem tag. */
export const UNTAGGED = "Outros";
