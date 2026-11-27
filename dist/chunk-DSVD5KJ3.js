"use client";

// src/integrations/ia/features/command-code-usage/components/CcCoverageNotes.tsx
import { jsxs } from "react/jsx-runtime";
var days = (count) => count === 1 ? "1 dia" : `${count} dias`;
var names = (list) => list.length <= 1 ? list[0] ?? "" : `${list.slice(0, -1).join(", ")} e ${list.at(-1)}`;
function sharedKeyGroups(scope) {
  if (!scope) return [];
  const groups = /* @__PURE__ */ new Map();
  for (const key of scope.keys) groups.set(key.account, [...groups.get(key.account) ?? [], key.name]);
  return [...groups.values()].filter((list) => list.length > 1);
}
function CcCoverageNotes({ chart, scope }) {
  const shared = sharedKeyGroups(scope);
  const cycleNote = scope?.cyclesDiffer && scope.cycleKeyName ? scope.cycleKeyName : null;
  const missing = chart?.missingDays ?? 0;
  const partial = chart?.partialDays ?? 0;
  const incomplete = chart?.incompleteDays ?? 0;
  if (!missing && !partial && !incomplete && !shared.length && !cycleNote) return null;
  return /* @__PURE__ */ jsxs("div", { className: "space-y-0.5 text-xs text-muted-foreground", role: "note", children: [
    missing > 0 && /* @__PURE__ */ jsxs("p", { "data-cc-note": "missing", children: [
      "Acumulado parcial: ",
      days(missing),
      " do ciclo sem dados da API da CLI, contados como 0."
    ] }),
    partial > 0 && /* @__PURE__ */ jsxs("p", { "data-cc-note": "partial", children: [
      days(partial),
      " com consumo entre duas leituras: o uso desse dia contou 0 e entra no dia seguinte."
    ] }),
    incomplete > 0 && /* @__PURE__ */ jsxs("p", { "data-cc-note": "incomplete", children: [
      days(incomplete),
      " sem dados de alguma conta: o uso dela nesses dias contou 0 na soma."
    ] }),
    shared.map((group) => /* @__PURE__ */ jsxs("p", { "data-cc-note": "shared", children: [
      "As chaves ",
      names(group),
      " s\xE3o da mesma conta: contadas uma vez na soma."
    ] }, group.join("|"))),
    cycleNote && /* @__PURE__ */ jsxs("p", { "data-cc-note": "cycle", children: [
      "As contas t\xEAm ciclos diferentes: o gr\xE1fico e a previs\xE3o seguem o ciclo da chave ",
      cycleNote,
      " (renova\xE7\xE3o mais pr\xF3xima)."
    ] })
  ] });
}

export {
  CcCoverageNotes
};
