/**
 * Ciclo da assinatura pelo dia de renovação (módulo PURO, OPE-203). O ciclo vai do dia de renovação ao mesmo dia
 * do mês seguinte (28 a 31 dias); renovação num dia que o mês não tem (ex.: 31 em abril) cai no último dia do mês.
 * A cota do dia é `mensalidade × (1 + IOF/spread%) ÷ dias do ciclo`, na moeda do plano.
 */
const DAY_MS = 86_400_000;
const daysInMonth = (year, month) => new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
const keyOf = (year, month, day) => new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);
/** Data de renovação num mês (dia limitado ao fim do mês). */
function renewalIn(year, month, renewalDay) {
    const normalized = new Date(Date.UTC(year, month, 1));
    return keyOf(normalized.getUTCFullYear(), normalized.getUTCMonth(), Math.min(renewalDay, daysInMonth(normalized.getUTCFullYear(), normalized.getUTCMonth())));
}
/** Ciclo que contém o dia (`AAAA-MM-DD`, UTC). */
export function cycleFor(dateKey, renewalDay) {
    const [year, month] = dateKey.split("-").map(Number);
    const thisMonth = renewalIn(year, month - 1, renewalDay);
    const start = dateKey >= thisMonth ? thisMonth : renewalIn(year, month - 2, renewalDay);
    const [sy, sm] = start.split("-").map(Number);
    const end = renewalIn(sy, sm, renewalDay);
    return { start, end, days: Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / DAY_MS) };
}
/** Mensalidade com IOF/spread, na moeda do plano. */
export function monthlyWithFees(billing) {
    return billing.amount * (1 + (billing.iofPercent ?? 0) / 100);
}
/** Cota de um dia do ciclo, na moeda do plano. */
export function dailyQuota(billing, dateKey) {
    return monthlyWithFees(billing) / cycleFor(dateKey, billing.renewalDay).days;
}
