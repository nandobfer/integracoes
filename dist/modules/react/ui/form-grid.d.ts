/** Espaçamento padrão dos formulários (cards e diálogos). */
declare const FORM_GRID = "grid gap-4 sm:grid-cols-2 sm:[&>*:last-child:nth-child(odd)]:col-span-2";
/** Espaçamento compacto (listas dinâmicas de campos, ex.: variáveis, parâmetros). */
declare const FORM_GRID_COMPACT = "grid gap-3 sm:grid-cols-2 sm:[&>*:last-child:nth-child(odd)]:col-span-2";
/** Espaçamento amplo (páginas de configuração, ex.: integrações). */
declare const FORM_GRID_WIDE = "grid gap-5 sm:grid-cols-2 sm:[&>*:last-child:nth-child(odd)]:col-span-2";
/**
 * Três campos curtos dividindo a mesma linha (ex.: SKU | Unidade | Preço). Use só quando a linha
 * tem exatamente 3 campos — com outra quantidade, prefira `FORM_GRID`.
 */
declare const FORM_GRID_3 = "grid gap-4 sm:grid-cols-3";

export { FORM_GRID, FORM_GRID_3, FORM_GRID_COMPACT, FORM_GRID_WIDE };
