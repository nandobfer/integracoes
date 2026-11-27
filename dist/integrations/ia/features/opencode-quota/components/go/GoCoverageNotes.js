"use client";
import { jsxs as _jsxs } from "react/jsx-runtime";
import { formatGoFullDate, goSharedKeyGroups } from "../../go-logic.js";
const days = (count) => (count === 1 ? "1 dia" : `${count} dias`);
const names = (list) => (list.length <= 1 ? (list[0] ?? "") : `${list.slice(0, -1).join(", ")} e ${list.at(-1)}`);
/**
 * Avisos discretos de cobertura do ciclo exibido: dias sem dados (contam 0 no acumulado), dias parciais e, na soma
 * de várias chaves (OPE-180), dias em que alguma assinatura ficou sem dados, chaves que leem a mesma assinatura e
 * de qual chave é o ciclo quando as assinaturas têm ciclos diferentes.
 */
export function GoCoverageNotes({ chart, scope = null }) {
    const shared = goSharedKeyGroups(scope);
    const cycleNote = scope?.cyclesDiffer && scope.cycleKeyName ? scope.cycleKeyName : null;
    if (!chart.missingDays && !chart.partialDays && !chart.incompleteDays && !shared.length && !cycleNote)
        return null;
    return (_jsxs("div", { className: "space-y-0.5 text-xs text-muted-foreground", role: "note", children: [chart.missingDays > 0 && (_jsxs("p", { "data-go-note": "missing", children: ["Acumulado parcial: ", days(chart.missingDays), " do ciclo sem dados, contados como 0 (o Console guarda o hist\u00F3rico desde", " ", formatGoFullDate(Date.parse(`${chart.historyFrom}T12:00:00.000Z`)), ")."] })), chart.partialDays > 0 && _jsxs("p", { "data-go-note": "partial", children: [days(chart.partialDays), " com uso de modelo sem cota no cat\u00E1logo do Go: esse custo ficou fora da soma."] }), chart.incompleteDays > 0 && _jsxs("p", { "data-go-note": "incomplete", children: [days(chart.incompleteDays), " sem dados de alguma assinatura: o uso dela nesses dias contou 0 na soma."] }), shared.map((group) => (_jsxs("p", { "data-go-note": "shared", children: ["As chaves ", names(group), " leem a mesma assinatura: contadas uma vez na soma."] }, group.join("|")))), cycleNote && (_jsxs("p", { "data-go-note": "cycle", children: ["As assinaturas t\u00EAm ciclos diferentes: o gr\u00E1fico e a previs\u00E3o seguem o ciclo da chave ", cycleNote, " (renova\u00E7\u00E3o mais pr\u00F3xima)."] }))] }));
}
