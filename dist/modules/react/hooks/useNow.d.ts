/** Instante atual, atualizado a cada `intervalMs` enquanto `active` (contagens regressivas). */
declare function useNow(intervalMs?: number, active?: boolean): number;
/** `mm:ss` de uma duração em milissegundos (negativa vira `00:00`). */
declare function formatCountdown(ms: number): string;

export { formatCountdown, useNow };
