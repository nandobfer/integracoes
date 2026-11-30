import { brandFromPair, brandValueNames, chartPalette, contrastRatio, hexToOklch, normalizeHex, oklchToHex, reachContrast } from "./color.js";
const NO_SHIFT = { reference: 0, neutral: 0, panel: 0 };
function hueShift(primaryHue, reference, shift) {
    const delta = ((primaryHue - reference + 540) % 360) - 180;
    return shift * Math.max(0, Math.cos((delta * Math.PI) / 180));
}
/** Abaixo deste croma a primária conta como cinza (neutros e painel perdem a matiz aos poucos). */
const ACHROMATIC_CHROMA = 0.06;
/** Acima desta luminosidade, hovered e pressed do destaque escuro escurecem em vez de clarear. */
const LIGHTEST_TO_LIGHTEN = 0.8;
/** Neutros: [claro, escuro]. Luminosidade e croma; a matiz vem da primária. */
const NEUTRALS = {
    text: [
        { l: 0.21, c: 0.012 },
        { l: 0.97, c: 0.004 },
    ],
    "text-subtle": [
        { l: 0.42, c: 0.016 },
        { l: 0.86, c: 0.01 },
    ],
    "text-subtlest": [
        { l: 0.53, c: 0.016 },
        { l: 0.72, c: 0.015 },
    ],
    "text-disabled": [
        { l: 0.72, c: 0.01 },
        { l: 0.43, c: 0.014 },
    ],
    icon: [
        { l: 0.21, c: 0.012 },
        { l: 0.97, c: 0.004 },
    ],
    "icon-subtle": [
        { l: 0.53, c: 0.016 },
        { l: 0.72, c: 0.015 },
    ],
    border: [
        { l: 0.915, c: 0.007 },
        { l: 0.27, c: 0.017 },
    ],
    "border-bold": [
        { l: 0.86, c: 0.009 },
        { l: 0.34, c: 0.017 },
    ],
    "border-input": [
        { l: 0.88, c: 0.009 },
        { l: 0.31, c: 0.017 },
    ],
    "background-neutral": [
        { l: 0.962, c: 0.005 },
        { l: 0.24, c: 0.017 },
    ],
    "background-neutral-hovered": [
        { l: 0.92, c: 0.007 },
        { l: 0.29, c: 0.017 },
    ],
    "background-neutral-subtle-hovered": [
        { l: 0.962, c: 0.005 },
        { l: 0.2, c: 0.018 },
    ],
    "background-neutral-bold": [
        { l: 0.53, c: 0.016 },
        { l: 0.72, c: 0.015 },
    ],
    "background-disabled": [
        { l: 0.962, c: 0.005 },
        { l: 0.2, c: 0.018 },
    ],
    "elevation-surface": [
        { l: 0.985, c: 0.003 },
        { l: 0.158, c: 0.021 },
    ],
    "elevation-surface-sunken": [
        { l: 0.962, c: 0.005 },
        { l: 0.13, c: 0.018 },
    ],
    "elevation-surface-raised": [
        { l: 1, c: 0 },
        { l: 0.192, c: 0.018 },
    ],
    "elevation-surface-overlay": [
        { l: 1, c: 0 },
        { l: 0.225, c: 0.018 },
    ],
    "text-inverse": [
        { l: 1, c: 0 },
        { l: 0.158, c: 0.021 },
    ],
};
export const themeNeutralTokens = Object.keys(NEUTRALS);
const hue = (h) => ((h % 360) + 360) % 360;
/** Tema completo a partir da primária. Cor inválida ou `null` → a de fábrica. */
export function deriveTheme(value, options) {
    const fallback = normalizeHex(options.defaultPrimary);
    if (!fallback)
        throw new Error("Cor de fábrica do tema inválida: use #RRGGBB");
    const shift = options.hueShift ?? NO_SHIFT;
    const primary = normalizeHex(value ?? "") ?? fallback;
    const base = hexToOklch(primary);
    const neutralHue = hue(base.h + hueShift(base.h, shift.reference, shift.neutral));
    // Primária quase cinza: a matiz não significa nada, e os neutros e o painel ficam cinza também.
    const chroma = Math.min(1, base.c / ACHROMATIC_CHROMA);
    const tone = ({ l, c }) => oklchToHex({ l, c: c * chroma, h: neutralHue });
    const neutrals = Object.fromEntries(themeNeutralTokens.map((token) => {
        const [light, dark] = NEUTRALS[token];
        return [token, { light: tone(light), dark: tone(dark) }];
    }));
    const darkRefs = [neutrals["text-inverse"].dark, neutrals["elevation-surface"].dark, neutrals["elevation-surface-raised"].dark];
    const boldDark = reachContrast(base, darkRefs, 1);
    const boldLight = reachContrast(base, [neutrals["text-inverse"].light, neutrals["elevation-surface"].light], -1);
    const pair = brandFromPair(oklchToHex(boldLight), oklchToHex(boldDark)) ?? brandFromPair(fallback, fallback);
    // Destaque muito claro (um neon): clarear mais não se vê e perde a cor; hovered e pressed escurecem.
    const darkStep = boldDark.l > LIGHTEST_TO_LIGHTEN ? -0.05 : 0.06;
    const brand = {
        light: pair.light,
        dark: {
            ...pair.dark,
            "bold-hovered": oklchToHex({ ...boldDark, l: boldDark.l + darkStep }),
            "bold-pressed": oklchToHex({ ...boldDark, l: boldDark.l + 2 * darkStep }),
        },
    };
    const panelHue = hue(base.h + hueShift(base.h, shift.reference, shift.panel));
    const panel = {
        bg: oklchToHex({ l: 0.215, c: 0.032 * chroma, h: panelHue }),
        glow: oklchToHex({ l: 0.26, c: 0.05 * chroma, h: panelHue }),
    };
    return { primary, adjusted: brand.dark.bold !== primary, brand, neutrals, panel, chart: chartPalette(brand.light.bold) };
}
/** As variáveis `--tema-*` do tema (nome → hex) e as `--chart-1..6`. */
export function themeVars(theme) {
    const vars = {};
    for (const token of themeNeutralTokens) {
        vars[`--tema-${token}-light`] = theme.neutrals[token].light;
        vars[`--tema-${token}-dark`] = theme.neutrals[token].dark;
    }
    for (const name of brandValueNames) {
        vars[`--tema-brand-${name}-light`] = theme.brand.light[name];
        vars[`--tema-brand-${name}-dark`] = theme.brand.dark[name];
    }
    vars["--tema-panel"] = theme.panel.bg;
    vars["--tema-panel-glow"] = theme.panel.glow;
    theme.chart.forEach((color, index) => {
        vars[`--chart-${index + 1}`] = color;
    });
    return vars;
}
const SAFE_NAME = /^--(tema-[a-z-]+|chart-[1-6])$/;
const SAFE_HEX = /^#[0-9a-f]{6}$/i;
/**
 * Regra CSS com o tema, para o `<style>` do layout raiz (no servidor, a página já abre com as cores). `:root:root`
 * vence qualquer `:root` do app sem depender da ordem.
 */
export function themeCss(theme) {
    const body = Object.entries(themeVars(theme))
        .filter(([name, hex]) => SAFE_NAME.test(name) && SAFE_HEX.test(hex))
        .map(([name, hex]) => `${name}: ${hex};`)
        .join(" ");
    return `:root:root { ${body} }`;
}
/** Para a prévia: o contraste do destaque de cada modo com o texto que fica sobre ele. */
export function themeContrast(theme) {
    return {
        light: contrastRatio(theme.brand.light.bold, theme.neutrals["text-inverse"].light),
        dark: contrastRatio(theme.brand.dark.bold, theme.neutrals["text-inverse"].dark),
    };
}
const ld = (name) => `light-dark(var(--tema-${name}-light), var(--tema-${name}-dark))`;
/**
 * Ponte com o shadcn: os tokens que os componentes (do app e da central) esperam, como cores completas, nos dois
 * modos. O app usa `--color-primary: var(--primary)` no `@theme inline` do Tailwind (sem `hsl(...)`) e a variante
 * `dark` por `[data-theme="dark"]`. Vai no mesmo `<style>` do `themeCss`.
 */
export const THEME_BRIDGE_CSS = [
    `:root { color-scheme: dark; }`,
    `[data-theme="light"] { color-scheme: light; }`,
    `[data-theme="dark"] { color-scheme: dark; }`,
    `:root, [data-theme] {`,
    `--background: ${ld("elevation-surface")};`,
    `--foreground: ${ld("text")};`,
    `--card: ${ld("elevation-surface-raised")};`,
    `--card-foreground: ${ld("text")};`,
    `--popover: ${ld("elevation-surface-overlay")};`,
    `--popover-foreground: ${ld("text")};`,
    `--primary: ${ld("brand-bold")};`,
    `--primary-hover: ${ld("brand-bold-hovered")};`,
    `--primary-foreground: ${ld("text-inverse")};`,
    `--primary-text: ${ld("brand-text")};`,
    `--primary-subtle: ${ld("brand-subtlest")};`,
    `--secondary: ${ld("background-neutral")};`,
    `--secondary-foreground: ${ld("text")};`,
    `--muted: ${ld("background-neutral")};`,
    `--muted-foreground: ${ld("text-subtlest")};`,
    `--accent: ${ld("background-neutral-hovered")};`,
    `--accent-foreground: ${ld("text")};`,
    `--destructive: light-dark(#C9372C, #F87168);`,
    `--destructive-foreground: ${ld("text-inverse")};`,
    `--border: ${ld("border")};`,
    `--input: ${ld("border-input")};`,
    `--ring: ${ld("brand-bold")};`,
    `--sidebar: ${ld("elevation-surface-sunken")};`,
    `--sidebar-foreground: ${ld("text-subtle")};`,
    `--sidebar-primary: ${ld("brand-bold")};`,
    `--sidebar-primary-foreground: ${ld("text-inverse")};`,
    `--sidebar-accent: ${ld("brand-subtlest")};`,
    `--sidebar-accent-foreground: ${ld("brand-text")};`,
    `--sidebar-border: ${ld("border")};`,
    `--panel: var(--tema-panel);`,
    `--panel-glow: var(--tema-panel-glow);`,
    `}`,
].join(" ");
