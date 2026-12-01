import { LANDING_SLOT_TYPE } from "./definition.js";
/** JSON com as chaves em ordem: a ordem das chaves (schema × criação) não conta como mudança. */
export function stableStringify(value) {
    if (Array.isArray(value))
        return `[${value.map(stableStringify).join(",")}]`;
    if (value && typeof value === "object")
        return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(",")}}`;
    return JSON.stringify(value) ?? "null";
}
/** Movimento todo no padrão (ou ausente) conta como "sem movimento": criar o objeto vazio não é mudança. */
const motionKey = (motion) => (motion && Object.values(motion).some((value) => value !== null) ? motion : null);
function canonical(value) {
    const { movimento, ...rest } = value;
    return { ...rest, movimento: motionKey(movimento) };
}
const same = (a, b) => stableStringify(a) === stableStringify(b);
function sectionProps(section) {
    const { blocos: _blocos, ...rest } = canonical(section);
    return rest;
}
export function diffLandingDocuments(current, draft) {
    const currentSections = new Map(current.secoes.map((section) => [section.id, section]));
    const draftSections = new Map(draft.secoes.map((section) => [section.id, section]));
    const currentBlocks = new Map(current.secoes.flatMap((section) => section.blocos.map((block) => [block.id, block])));
    const draftBlocks = new Map(draft.secoes.flatMap((section) => section.blocos.map((block, index) => [block.id, { block, section: section.id, index }])));
    const changed = new Set();
    const diff = {
        secoesNovas: 0,
        secoesRemovidas: 0,
        secoesAlteradas: 0,
        blocosNovos: 0,
        blocosRemovidos: 0,
        blocosAlterados: 0,
        ordemAlterada: false,
        seoAlterado: !same(current.seo, draft.seo),
        movimentoAlterado: !same(motionKey(current.movimento), motionKey(draft.movimento)),
        slots: draft.secoes.reduce((total, section) => total + section.blocos.filter((block) => block.tipo === LANDING_SLOT_TYPE).length, 0),
        alterados: [],
    };
    for (const [blockId, entry] of draftBlocks) {
        const before = currentBlocks.get(blockId);
        if (!before) {
            diff.blocosNovos++;
            changed.add(blockId);
            changed.add(entry.section);
        }
        else if (!same(canonical(before), canonical(entry.block))) {
            diff.blocosAlterados++;
            changed.add(blockId);
            changed.add(entry.section);
        }
    }
    for (const [blockId] of currentBlocks)
        if (!draftBlocks.has(blockId))
            diff.blocosRemovidos++;
    for (const section of draft.secoes) {
        const before = currentSections.get(section.id);
        if (!before) {
            diff.secoesNovas++;
            continue;
        }
        const blockOrder = (s) => s.blocos.map((block) => block.id).join(",");
        const blocksRemoved = before.blocos.some((block) => !draftBlocks.has(block.id));
        if (changed.has(section.id) || blocksRemoved || !same(sectionProps(before), sectionProps(section)) || blockOrder(before) !== blockOrder(section)) {
            diff.secoesAlteradas++;
            changed.add(section.id);
        }
    }
    for (const [sectionId] of currentSections)
        if (!draftSections.has(sectionId))
            diff.secoesRemovidas++;
    const order = (doc) => doc.secoes.map((section) => section.id).filter((sectionId) => currentSections.has(sectionId) && draftSections.has(sectionId));
    diff.ordemAlterada = order(current).join(",") !== order(draft).join(",");
    diff.alterados = [...changed];
    return diff;
}
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
/** "3 seções alteradas, 1 elemento novo, 2 slots" (sem mudança: "Sem alterações"). */
export function formatLandingDiff(diff) {
    const parts = [];
    if (diff.secoesAlteradas)
        parts.push(plural(diff.secoesAlteradas, "seção alterada", "seções alteradas"));
    if (diff.secoesNovas)
        parts.push(plural(diff.secoesNovas, "seção nova", "seções novas"));
    if (diff.secoesRemovidas)
        parts.push(plural(diff.secoesRemovidas, "seção removida", "seções removidas"));
    if (diff.blocosNovos)
        parts.push(plural(diff.blocosNovos, "elemento novo", "elementos novos"));
    if (diff.blocosRemovidos)
        parts.push(plural(diff.blocosRemovidos, "elemento removido", "elementos removidos"));
    if (diff.ordemAlterada)
        parts.push("ordem das seções alterada");
    if (diff.seoAlterado)
        parts.push("título ou descrição nos buscadores alterados");
    if (diff.movimentoAlterado)
        parts.push("animações da página alteradas");
    if (!parts.length)
        return "Sem alterações";
    if (diff.slots)
        parts.push(plural(diff.slots, "slot", "slots"));
    return parts.join(", ");
}
export const hasLandingChanges = (diff) => diff.secoesAlteradas + diff.secoesNovas + diff.secoesRemovidas + diff.blocosNovos + diff.blocosRemovidos + diff.blocosAlterados > 0 || diff.ordemAlterada || diff.seoAlterado || diff.movimentoAlterado;
