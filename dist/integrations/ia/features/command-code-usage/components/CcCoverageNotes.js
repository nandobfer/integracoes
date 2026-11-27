"use client";
import { jsxs as _jsxs } from "react/jsx-runtime";
const days = (count) => (count === 1 ? "1 dia" : `${count} dias`);
const names = (list) => (list.length <= 1 ? (list[0] ?? "") : `${list.slice(0, -1).join(", ")} e ${list.at(-1)}`);
function sharedKeyGroups(scope) {
    if (!scope)
        return [];
    const groups = new Map();
    for (const key of scope.keys)
        groups.set(key.account, [...(groups.get(key.account) ?? []), key.name]);
    return [...groups.values()].filter((list) => list.length > 1);
}
/**
 * Avisos discretos de cobertura do ciclo do Command Code: dias sem dados (contam 0), dias com leitura inconsistente
 * (consumo entre duas leituras), dias sem dados de alguma conta, chaves da mesma conta e de qual chave é o ciclo.
 */
export function CcCoverageNotes({ chart, scope }) {
    const shared = sharedKeyGroups(scope);
    const cycleNote = scope?.cyclesDiffer && scope.cycleKeyName ? scope.cycleKeyName : null;
    const missing = chart?.missingDays ?? 0;
    const partial = chart?.partialDays ?? 0;
    const incomplete = chart?.incompleteDays ?? 0;
    if (!missing && !partial && !incomplete && !shared.length && !cycleNote)
        return null;
    return (_jsxs("div", { className: "space-y-0.5 text-xs text-muted-foreground", role: "note", children: [missing > 0 && _jsxs("p", { "data-cc-note": "missing", children: ["Acumulado parcial: ", days(missing), " do ciclo sem dados da API da CLI, contados como 0."] }), partial > 0 && _jsxs("p", { "data-cc-note": "partial", children: [days(partial), " com consumo entre duas leituras: o uso desse dia contou 0 e entra no dia seguinte."] }), incomplete > 0 && _jsxs("p", { "data-cc-note": "incomplete", children: [days(incomplete), " sem dados de alguma conta: o uso dela nesses dias contou 0 na soma."] }), shared.map((group) => (_jsxs("p", { "data-cc-note": "shared", children: ["As chaves ", names(group), " s\u00E3o da mesma conta: contadas uma vez na soma."] }, group.join("|")))), cycleNote && _jsxs("p", { "data-cc-note": "cycle", children: ["As contas t\u00EAm ciclos diferentes: o gr\u00E1fico e a previs\u00E3o seguem o ciclo da chave ", cycleNote, " (renova\u00E7\u00E3o mais pr\u00F3xima)."] })] }));
}
