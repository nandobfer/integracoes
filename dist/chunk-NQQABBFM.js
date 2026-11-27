"use client";

// src/integrations/ia/features/opencode-quota/components/go/GoCoverageNotes.tsx
import { formatGoFullDate, goSharedKeyGroups } from "@nandobfer/integracoes/modules/integrations/ia/features/opencode-quota/go-logic";
import { jsxs } from "react/jsx-runtime";
var days = (count) => count === 1 ? "1 dia" : `${count} dias`;
var names = (list) => list.length <= 1 ? list[0] ?? "" : `${list.slice(0, -1).join(", ")} e ${list.at(-1)}`;
function GoCoverageNotes({ chart, scope = null }) {
  const shared = goSharedKeyGroups(scope);
  const cycleNote = scope?.cyclesDiffer && scope.cycleKeyName ? scope.cycleKeyName : null;
  if (!chart.missingDays && !chart.partialDays && !chart.incompleteDays && !shared.length && !cycleNote) return null;
  return /* @__PURE__ */ jsxs("div", { className: "space-y-0.5 text-xs text-muted-foreground", role: "note", children: [
    chart.missingDays > 0 && /* @__PURE__ */ jsxs("p", { "data-go-note": "missing", children: [
      "Acumulado parcial: ",
      days(chart.missingDays),
      " do ciclo sem dados, contados como 0 (o Console guarda o hist\xF3rico desde",
      " ",
      formatGoFullDate(Date.parse(`${chart.historyFrom}T12:00:00.000Z`)),
      ")."
    ] }),
    chart.partialDays > 0 && /* @__PURE__ */ jsxs("p", { "data-go-note": "partial", children: [
      days(chart.partialDays),
      " com uso de modelo sem cota no cat\xE1logo do Go: esse custo ficou fora da soma."
    ] }),
    chart.incompleteDays > 0 && /* @__PURE__ */ jsxs("p", { "data-go-note": "incomplete", children: [
      days(chart.incompleteDays),
      " sem dados de alguma assinatura: o uso dela nesses dias contou 0 na soma."
    ] }),
    shared.map((group) => /* @__PURE__ */ jsxs("p", { "data-go-note": "shared", children: [
      "As chaves ",
      names(group),
      " leem a mesma assinatura: contadas uma vez na soma."
    ] }, group.join("|"))),
    cycleNote && /* @__PURE__ */ jsxs("p", { "data-go-note": "cycle", children: [
      "As assinaturas t\xEAm ciclos diferentes: o gr\xE1fico e a previs\xE3o seguem o ciclo da chave ",
      cycleNote,
      " (renova\xE7\xE3o mais pr\xF3xima)."
    ] })
  ] });
}

export {
  GoCoverageNotes
};
