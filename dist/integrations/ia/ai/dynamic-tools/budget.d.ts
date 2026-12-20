/**
 * Resposta da busca dentro de um orçamento de caracteres e leitura de esquemas grandes por partes. Puro: quem adota
 * escolhe os tetos (o orçamento da lista e o teto real, abaixo do corte de saída das ferramentas do agente).
 */
/** Orçamento padrão da lista de resultados (caracteres do JSON). */
export declare const SEARCH_OUTPUT_BUDGET = 24000;
/** Teto real padrão da resposta: abaixo de um corte de saída de 30 mil caracteres, com folga. */
export declare const SEARCH_OUTPUT_HARD_LIMIT = 29000;
/** Máximo de resultados devolvidos pela busca. */
export declare const DYNAMIC_SEARCH_LIMIT = 6;
/**
 * Máximo de partes que a leitura de um esquema anuncia: o MESMO teto do `parte` aceito pela busca, para nunca orientar
 * a ler uma parte que o próprio contrato recusa. Esquema que precisaria de mais partes não é anunciado.
 */
export declare const SCHEMA_MAX_PARTS = 100;
export declare const SCHEMA_IN_PARTS = "esquema grande demais para vir junto: chame ferramentas_buscar com { nome } (e depois { nome, parte }) para ler o esquema por partes.";
export declare const OVER_BUDGET = "Mais ferramentas casaram, mas ficaram de fora pelo tamanho dos esquemas: refine a consulta, informe o dom\u00EDnio ou busque pelo nome.";
export declare const SCHEMA_UNREADABLE = "O esquema desta ferramenta \u00E9 grande demais para ser lido aqui; n\u00E3o d\u00E1 para us\u00E1-la por este caminho.";
export declare const NOTHING_FOUND = "Nada encontrado com esses termos. Tente outras palavras ou outro dom\u00EDnio.";
export declare const SCHEMA_NOT_READ = "O esquema desta ferramenta n\u00E3o p\u00F4de ser lido agora.";
/** Um resultado da busca como vai ao modelo. */
export interface DynamicSearchResultHit {
    nome: string;
    titulo: string;
    resumo: string;
    risco: string;
    esquema: Record<string, unknown> | null;
    aviso?: string;
    parte?: number;
    totalPartes?: number;
}
export interface DynamicSearchResult {
    encontradas: DynamicSearchResultHit[];
    aviso?: string;
}
/**
 * Monta a resposta da busca dentro do orçamento ANTES de serializar (o corte de saída das ferramentas quebraria o JSON
 * no meio de um esquema). O 1º resultado vem inteiro sempre que couber no teto real (`hard`); os seguintes entram
 * inteiros, na ordem, enquanto couberem no orçamento da lista (`soft`). Esquema que nem sozinho cabe no teto entra sem o
 * esquema, com o aviso de ler por partes (`nome`/`parte`); os que não cabem mais saem e a resposta avisa.
 */
export declare function budgetedSearchResult(hits: readonly DynamicSearchResultHit[], soft?: number, hard?: number): DynamicSearchResult;
/**
 * Esquema em partes, cada uma um JSON Schema válido: as propriedades divididas em ordem para caber em `budget`, com o
 * `required` de cada parte restrito às suas propriedades. Esquema sem `properties`, ou cujos campos comuns (tudo fora
 * de `properties`/`required`, ex.: um `additionalProperties` grande) já não cabem numa parte, vira trechos do texto
 * JSON, na ordem. Custo LINEAR no tamanho do esquema: os campos comuns e cada propriedade são medidos uma vez só.
 * Com `maxParts`, para de dividir assim que passar dele (a busca só precisa saber se cabe).
 */
export declare function schemaParts(schema: Record<string, unknown>, budget?: number, maxParts?: number): Array<Record<string, unknown>>;
/**
 * Leitura do esquema de UMA ferramenta pelo nome: inteiro se couber no teto real, senão a parte pedida (1-based), com o
 * aviso de como juntar as partes. Nunca devolve algo maior que `hard`.
 */
export declare function schemaByNameResult(entry: Omit<DynamicSearchResultHit, "esquema" | "aviso" | "parte" | "totalPartes">, esquema: Record<string, unknown>, part: number, soft?: number, hard?: number): DynamicSearchResult;
/**
 * Ajuste final da lista da busca: só anuncia "ler por partes" quando o esquema cabe no máximo de partes aceito pelo
 * `parte`; senão troca o aviso pelo de esquema ilegível.
 */
export declare function withReadableParts(result: DynamicSearchResult, schemaOf: (name: string) => Record<string, unknown> | null, soft?: number): DynamicSearchResult;
