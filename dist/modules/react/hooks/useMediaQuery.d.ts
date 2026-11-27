/**
 * Consulta de mídia reativa. Antes da primeira medição (SSR) devolve `false`, como o
 * `getServerSnapshot` exige; sem `matchMedia` no ambiente (jsdom de teste) também devolve `false`.
 */
declare function useMediaQuery(query: string): boolean;
/** Consulta de celular: abaixo de `md` (768px). */
declare const MOBILE_MEDIA_QUERY = "(max-width: 767px)";
/**
 * Celular (`< md`). A tela de Tarefas troca a tabela por cards compactos aqui — por isso a
 * apresentação é escolhida em JS (só a ativa monta) e não apenas por classes responsivas.
 */
declare function useIsMobile(): boolean;

export { MOBILE_MEDIA_QUERY, useIsMobile, useMediaQuery };
