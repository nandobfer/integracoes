/**
 * Ferramentas sob demanda para agentes (ZC-88; lista fixa com ferramenta-proxy na ZC-91; trazido do Zaturno para a lib
 * na OPE-267) — tipos públicos do núcleo genérico.
 *
 * Este diretório é PURO e independente de qualquer agente: não importa código de app, Mongoose, zod nem o registro de
 * ferramentas. Quem adota recebe daqui a busca, o bloco de prompt, o cache de esquemas e o orçamento da resposta da
 * busca, e continua dono da política (quem pode usar o quê), da execução pela proxy e da persistência. Guia:
 * `docs/ia-provedores-e-agentes.md`, "Ferramentas sob demanda e cache de prompt".
 */
export {};
