/**
 * Datas e dinheiro dos custos de IA (módulo PURO, OPE-203). O câmbio vale pelo dia do passo no horário de Brasília;
 * o rateio de assinatura, pelo dia UTC (o das APIs de cota). Valor desconhecido é `null` e aparece "—", nunca zero.
 */
/** Dia `AAAA-MM-DD` no horário de Brasília. */
declare function brasiliaDateKey(at: Date): string;
/** Dia `AAAA-MM-DD` em UTC. */
declare function utcDateKey(at: Date): string;
declare const roundMoney: (value: number) => number;
declare function formatUsd(value: number | null | undefined): string;
declare function formatBrl(value: number | null | undefined): string;
/** "US$ 1,23 · R$ 6,15" (o R$ some quando a cotação não existe). */
declare function formatMoneyPair(usdValue: number | null | undefined, brlValue: number | null | undefined): string;

export { brasiliaDateKey, formatBrl, formatMoneyPair, formatUsd, roundMoney, utcDateKey };
