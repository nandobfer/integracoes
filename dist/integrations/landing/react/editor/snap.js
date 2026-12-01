/**
 * Contas do arraste de espaçamento e de largura (módulo PURO). Tudo em coordenadas da PÁGINA (dentro da prévia); a
 * distância de atração vem em pixels da TELA e é dividida pelo zoom, para "grudar" igual em qualquer nível de zoom.
 */
/** Distância de atração das guias, em pixels da tela. */
export const LANDING_SNAP_SCREEN_PX = 8;
export const snapThreshold = (scale) => LANDING_SNAP_SCREEN_PX / Math.max(scale, 0.05);
/** Passo da escala mais próximo de um valor em px (nunca negativo). */
export function nearestStep(steps, px) {
    const target = Math.max(0, px);
    return steps.reduce((best, step) => (Math.abs(step.px - target) < Math.abs(best.px - target) ? step : best), steps[0]);
}
/** Atrai a posição para a guia mais próxima dentro da distância (`null` = nenhuma guia perto). */
export function snapToGuides(position, guides, threshold) {
    let best = null;
    for (const guide of guides)
        if (Math.abs(guide - position) <= threshold && (best === null || Math.abs(guide - position) < Math.abs(best - position)))
            best = guide;
    return { position: best ?? position, guide: best };
}
/** Valor de espaçamento depois de arrastar: guias primeiro, depois o passo da escala mais próximo. */
export function dragSpacing(input) {
    const snapped = snapToGuides(input.edgeStart + input.delta, input.guides, snapThreshold(input.scale));
    return { step: nearestStep(input.steps, input.startPx + (snapped.position - input.edgeStart)), guide: snapped.guide };
}
/** Colunas ocupadas por uma largura arrastada numa grade de `total` colunas (de 1 até `total`). */
export function columnsForWidth(width, contentWidth, total, scale) {
    const columnWidth = contentWidth / Math.max(total, 1);
    const guides = Array.from({ length: total }, (_, index) => (index + 1) * columnWidth);
    const snapped = snapToGuides(width, guides, Math.max(snapThreshold(scale), columnWidth / 2));
    const colunas = Math.min(total, Math.max(1, Math.round(snapped.position / columnWidth)));
    return { colunas, guide: colunas * columnWidth };
}
/**
 * Passo de tamanho mais perto do arraste: `px` fixo (altura do logo) ou `fracao` da largura disponível (largura da
 * imagem, com `available` em px). Passos sem a medida do modo são ignorados; sem nenhum, `null`.
 */
export function nearestSize(options, value, available) {
    const measured = options
        .map((option) => ({ option, px: option.px ?? (option.fracao !== undefined && available ? option.fracao * available : null) }))
        .filter((entry) => entry.px !== null);
    if (!measured.length)
        return null;
    return measured.reduce((best, entry) => (Math.abs(entry.px - value) < Math.abs(best.px - value) ? entry : best)).option;
}
/** Guias horizontais da página: bordas de cima e de baixo e o centro de cada elemento. */
export function horizontalGuides(rects, exclude) {
    const out = [];
    for (const rect of rects) {
        if (exclude && rect.top === exclude.top && rect.height === exclude.height)
            continue;
        out.push(rect.top, rect.top + rect.height, rect.top + rect.height / 2);
    }
    return out;
}
