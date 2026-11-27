"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { motion, useReducedMotion } from "framer-motion";
import { AnimatedNumber } from "../motion/AnimatedNumber.js";
import { cn } from "../lib/utils.js";
import { USAGE_LEVEL_CLASSES, USAGE_PULSE_PERCENT, usageLevel } from "../../core/usage-level.js";
/** % inteiro (padrão) ou com casas decimais em pt-BR (ex.: 43,9%). */
const percentFormatter = (fractionDigits) => (value) => fractionDigits > 0 ? `${value.toLocaleString("pt-BR", { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits })}%` : `${Math.round(value)}%`;
/** Cor fixa da primária (progresso que não é consumo, ex.: deploy), sem faixa nem pulso. */
const PRIMARY_CLASSES = { bar: "bg-primary", text: "text-primary" };
/**
 * Barra de consumo compartilhada (quota do OpenCode e recursos do servidor): rótulo, detalhe e %
 * animado à direita, barra colorida pela faixa (`usageLevel`), largura animada com Framer Motion e
 * pulso no vermelho a partir de 95% — sem animação com movimento reduzido. Também serve a progresso
 * (`tone="primary"`), inclusive indeterminado (`percent={null}`).
 */
export function UsageBar({ label, percent, ariaLabel, ariaValueText, detail, detailTitle, dataAttributes, fractionDigits = 0, tone = "level" }) {
    const reduceMotion = useReducedMotion();
    const indeterminate = percent === null;
    const used = indeterminate ? 0 : Math.min(100, Math.max(0, percent));
    const level = usageLevel(used);
    const colors = tone === "primary" ? PRIMARY_CLASSES : USAGE_LEVEL_CLASSES[level];
    const pulse = tone === "level" && level === "critical" && used >= USAGE_PULSE_PERCENT && !reduceMotion;
    const stateAttributes = tone === "level" ? { "data-level": level } : { "data-tone": tone };
    return (_jsxs("div", { className: "space-y-1", ...stateAttributes, "data-indeterminate": indeterminate ? "true" : undefined, ...dataAttributes, children: [_jsxs("div", { className: "flex items-baseline justify-between gap-2 text-[11px]", children: [_jsx("span", { className: "truncate text-muted-foreground", children: label }), _jsxs("span", { className: "flex shrink-0 items-baseline gap-1.5", children: [detail !== undefined && detail !== null && (_jsx("span", { className: "text-[10px] text-muted-foreground", title: detailTitle, children: detail })), !indeterminate && _jsx(AnimatedNumber, { value: used, formatter: percentFormatter(fractionDigits), className: cn("font-mono font-semibold tabular-nums transition-colors duration-300", colors.text) })] })] }), _jsx("div", { role: "progressbar", "aria-label": ariaLabel, "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": indeterminate ? undefined : Math.round(used), "aria-valuetext": ariaValueText, className: "relative h-1.5 w-full overflow-hidden rounded-full bg-muted", children: indeterminate ? (_jsx(motion.div, { "data-indeterminate-bar": true, className: cn("absolute inset-y-0 w-[30%] rounded-full", colors.bar), initial: { left: reduceMotion ? "35%" : "-30%" }, animate: { left: reduceMotion ? "35%" : ["-30%", "100%"] }, transition: reduceMotion ? { duration: 0 } : { duration: 1.4, repeat: Infinity, ease: "easeInOut" } })) : (_jsx(motion.div, { className: cn("h-full rounded-full transition-colors duration-300", colors.bar), initial: { width: 0 }, animate: { width: `${used}%`, opacity: pulse ? [1, 0.55, 1] : 1 }, transition: {
                        width: { duration: reduceMotion ? 0 : 0.6, ease: "easeOut" },
                        opacity: pulse ? { duration: 1.6, repeat: Infinity, ease: "easeInOut" } : { duration: 0.2 },
                    } })) })] }));
}
