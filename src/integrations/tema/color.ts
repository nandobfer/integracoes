/**
 * Cor do Tema: conversões e contraste, extraídos do whitelabel do Zaturno (ZC-3). Os cálculos usam OKLCH (perceptual)
 * e o contraste da WCAG 2.x. Sem dependências: roda no servidor e no navegador.
 */

export const brandValueNames = ["bold", "bold-hovered", "bold-pressed", "subtlest", "text"] as const
export type BrandValueName = (typeof brandValueNames)[number]
export type BrandValues = Record<BrandValueName, string>

/** Contraste mínimo do texto sobre a marca e da marca como texto (WCAG AA, texto normal). */
export const MIN_CONTRAST = 4.5

// Texto sobre a marca e superfícies de referência, nos dois modos.
const onBrand = { light: "#FFFFFF", dark: "#111714" }
const surface = { light: "#FFFFFF", dark: "#111714" }

const hexPattern = /^#?([0-9a-f]{6})$/i

/** "#1c5d7a", "1C5D7A" → "#1C5D7A"; qualquer outra coisa → null. */
export function normalizeHex(value: string): string | null {
    const match = hexPattern.exec(value.trim())
    return match ? `#${match[1]!.toUpperCase()}` : null
}

type Rgb = [number, number, number]

function hexToRgb(hex: string): Rgb {
    const n = parseInt(hex.slice(1), 16)
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

function rgbToHex(rgb: Rgb): string {
    return `#${rgb
        .map((c) =>
            Math.round(Math.min(1, Math.max(0, c)) * 255)
                .toString(16)
                .padStart(2, "0"),
        )
        .join("")
        .toUpperCase()}`
}

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const fromLinear = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)

/** Luminância relativa da WCAG 2.x. */
export function relativeLuminance(hex: string): number {
    const [r, g, b] = hexToRgb(hex).map(toLinear) as Rgb
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrastRatio(a: string, b: string): number {
    const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x) as [number, number]
    return (hi + 0.05) / (lo + 0.05)
}

export type Oklch = { l: number; c: number; h: number }

export function hexToOklch(hex: string): Oklch {
    const [r, g, b] = hexToRgb(hex).map(toLinear) as Rgb
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
    const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
    const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
    return { l: L, c: Math.hypot(A, B), h: (Math.atan2(B, A) * 180) / Math.PI }
}

/** OKLCH → sRGB linear, sem cortar (pode sair do intervalo 0–1). */
function oklchToLinear({ l, c, h }: Oklch): Rgb {
    const a = c * Math.cos((h * Math.PI) / 180)
    const b = c * Math.sin((h * Math.PI) / 180)
    const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
    const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
    const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
    return [4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_, -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_, -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_]
}

const inGamut = (rgb: Rgb) => rgb.every((c) => c >= -0.0001 && c <= 1.0001)

/** OKLCH → hex. Fora do sRGB, reduz o croma (mantém tom e luminosidade). */
export function oklchToHex(color: Oklch): string {
    let { c } = color
    if (!inGamut(oklchToLinear(color))) {
        let lo = 0
        let hi = c
        for (let i = 0; i < 24; i++) {
            const mid = (lo + hi) / 2
            if (inGamut(oklchToLinear({ ...color, c: mid }))) lo = mid
            else hi = mid
        }
        c = lo
    }
    return rgbToHex(oklchToLinear({ ...color, c }).map(fromLinear) as Rgb)
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

/**
 * Anda na luminosidade (para baixo ou para cima) até a cor atingir o contraste com todas as referências.
 * Devolve a cor mais próxima da original que passa.
 */
export function reachContrast(color: Oklch, against: string[], direction: -1 | 1): Oklch {
    let current = color
    for (let i = 0; i < 200; i++) {
        const hex = oklchToHex(current)
        if (against.every((ref) => contrastRatio(hex, ref) >= MIN_CONTRAST)) return current
        current = { ...current, l: clamp(current.l + direction * 0.005, 0, 1) }
    }
    return current
}

const shift = (color: Oklch, dl: number): Oklch => ({ ...color, l: clamp(color.l + dl, 0, 1) })

/**
 * Os 5 valores de marca a partir de um par já escolhido (destaque no claro e no escuro). Cada lado só muda se não
 * atingir o contraste. Cor inválida: null.
 */
export function brandFromPair(lightValue: string, darkValue: string): { light: BrandValues; dark: BrandValues } | null {
    const lightHex = normalizeHex(lightValue)
    const darkHex = normalizeHex(darkValue)
    if (!lightHex || !darkHex) return null
    return brandValues(reachContrast(hexToOklch(lightHex), [onBrand.light, surface.light], -1), reachContrast(hexToOklch(darkHex), [onBrand.dark, surface.dark], 1))
}

/**
 * Abaixo desta luminosidade, escurecer mais não se vê: hovered e pressed do modo claro clareiam, partindo de pelo
 * menos `minLighten` (perto do preto, passos pequenos também não se veem).
 */
const darkestToDarken = 0.32
const minLighten = 0.24

function brandValues(boldLight: Oklch, boldDark: Oklch): { light: BrandValues; dark: BrandValues } {
    const lighten = boldLight.l < darkestToDarken
    const from = lighten ? { ...boldLight, l: Math.max(boldLight.l, minLighten) } : boldLight
    const step = lighten ? 0.06 : -0.06
    const light: BrandValues = {
        bold: oklchToHex(boldLight),
        "bold-hovered": oklchToHex(shift(from, step)),
        "bold-pressed": oklchToHex(shift(from, 2 * step)),
        subtlest: oklchToHex({ l: 0.955, c: Math.min(boldLight.c, 0.018), h: boldLight.h }),
        text: oklchToHex(boldLight),
    }
    const dark: BrandValues = {
        bold: oklchToHex(boldDark),
        "bold-hovered": oklchToHex(shift(boldDark, 0.06)),
        "bold-pressed": oklchToHex(shift(boldDark, 0.12)),
        subtlest: oklchToHex({ l: 0.28, c: Math.min(boldDark.c, 0.04), h: boldDark.h }),
        text: oklchToHex(boldDark),
    }
    return { light, dark }
}

function hexToHsl(hex: string): [number, number, number] {
    const value = parseInt(hex.slice(1), 16)
    const [r, g, b] = [(value >> 16) & 255, (value >> 8) & 255, value & 255].map((v) => v / 255) as Rgb
    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    const l = (max + min) / 2
    if (max === min) return [0, 0, l * 100]
    const d = max - min
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4
    return [h * 60, s * 100, l * 100]
}

function hslToHex(h: number, s: number, l: number): string {
    const hue = ((h % 360) + 360) % 360
    const sat = Math.min(100, Math.max(0, s)) / 100
    const lig = Math.min(100, Math.max(0, l)) / 100
    const k = (n: number) => (n + hue / 30) % 12
    const a = sat * Math.min(lig, 1 - lig)
    const f = (n: number) => lig - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
    return `#${[f(0), f(8), f(4)].map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("")}`
}

/** Seis cores de gráfico a partir da cor da marca (tons vizinhos no círculo cromático, luminosidade alternada). */
export function chartPalette(primary: string): string[] {
    const base = (normalizeHex(primary) ?? "#808080").toLowerCase()
    const [h, s, l] = hexToHsl(base)
    // Marca quase cinza: dá saturação mínima aos vizinhos para não virar tudo cinza.
    const sat = Math.max(s, 45)
    const mid = Math.min(Math.max(l, 38), 58)
    const steps: Array<[number, number, number]> = [
        [40, sat * 0.9, mid + 10],
        [-40, sat * 0.85, mid - 6],
        [0, sat * 0.6, mid + 22],
        [80, sat * 0.75, mid + 4],
        [-90, sat * 0.7, mid + 14],
    ]
    return [base, ...steps.map(([dh, ds, dl]) => hslToHex(h + dh, ds, dl))]
}
