import { type BrandValues } from "./color";
/**
 * Tema derivado (extraído do Zaturno, ZC-3): todas as cores da interface saem de uma cor só, a primária.
 *
 * - Marca: no Escuro, a própria primária (só clareia se o texto escuro sobre ela não atingir 4,5:1); no Claro, a mesma
 *   matiz escurecida até 4,5:1 com o texto branco e com a superfície.
 * - Neutros (texto, ícones, bordas, fundos e superfícies dos dois modos): croma baixo, na matiz da primária (ou numa
 *   vizinha, com `hueShift`), com luminosidades calibradas.
 * - Painel: o tom muito escuro da primária para barras e o brilho das telas de entrada.
 *
 * Saída em variáveis `--tema-*` (`themeCss`), que `THEME_BRIDGE_CSS` liga aos tokens do shadcn (`--background`,
 * `--primary`...) com `light-dark()`: o modo vem do `color-scheme` do `<html>` (ver `mode.ts`). Só hex calculados
 * entram no CSS. Módulo puro: roda no servidor e no navegador (prévia do editor).
 */
/**
 * Desvio de matiz dos neutros e do painel em relação à primária, perto de uma matiz de referência (o Zaturno usa
 * `{ reference: 155, neutral: 80, panel: 38 }`: neon verde → neutros azulados). O desvio vale inteiro na referência e
 * some à medida que a primária se afasta dela (a 90° ou mais, os neutros ficam na própria matiz da primária).
 */
export interface ThemeHueShift {
    reference: number;
    neutral: number;
    panel: number;
}
export interface DeriveThemeOptions {
    /** Cor de fábrica: vale quando a salva é `null` ou inválida. */
    defaultPrimary: string;
    /** Padrão: sem desvio (neutros e painel na matiz da primária). */
    hueShift?: ThemeHueShift;
}
/** Neutros: [claro, escuro]. Luminosidade e croma; a matiz vem da primária. */
declare const NEUTRALS: {
    readonly text: readonly [{
        readonly l: 0.21;
        readonly c: 0.012;
    }, {
        readonly l: 0.97;
        readonly c: 0.004;
    }];
    readonly "text-subtle": readonly [{
        readonly l: 0.42;
        readonly c: 0.016;
    }, {
        readonly l: 0.86;
        readonly c: 0.01;
    }];
    readonly "text-subtlest": readonly [{
        readonly l: 0.53;
        readonly c: 0.016;
    }, {
        readonly l: 0.72;
        readonly c: 0.015;
    }];
    readonly "text-disabled": readonly [{
        readonly l: 0.72;
        readonly c: 0.01;
    }, {
        readonly l: 0.43;
        readonly c: 0.014;
    }];
    readonly icon: readonly [{
        readonly l: 0.21;
        readonly c: 0.012;
    }, {
        readonly l: 0.97;
        readonly c: 0.004;
    }];
    readonly "icon-subtle": readonly [{
        readonly l: 0.53;
        readonly c: 0.016;
    }, {
        readonly l: 0.72;
        readonly c: 0.015;
    }];
    readonly border: readonly [{
        readonly l: 0.915;
        readonly c: 0.007;
    }, {
        readonly l: 0.27;
        readonly c: 0.017;
    }];
    readonly "border-bold": readonly [{
        readonly l: 0.86;
        readonly c: 0.009;
    }, {
        readonly l: 0.34;
        readonly c: 0.017;
    }];
    readonly "border-input": readonly [{
        readonly l: 0.88;
        readonly c: 0.009;
    }, {
        readonly l: 0.31;
        readonly c: 0.017;
    }];
    readonly "background-neutral": readonly [{
        readonly l: 0.962;
        readonly c: 0.005;
    }, {
        readonly l: 0.24;
        readonly c: 0.017;
    }];
    readonly "background-neutral-hovered": readonly [{
        readonly l: 0.92;
        readonly c: 0.007;
    }, {
        readonly l: 0.29;
        readonly c: 0.017;
    }];
    readonly "background-neutral-subtle-hovered": readonly [{
        readonly l: 0.962;
        readonly c: 0.005;
    }, {
        readonly l: 0.2;
        readonly c: 0.018;
    }];
    readonly "background-neutral-bold": readonly [{
        readonly l: 0.53;
        readonly c: 0.016;
    }, {
        readonly l: 0.72;
        readonly c: 0.015;
    }];
    readonly "background-disabled": readonly [{
        readonly l: 0.962;
        readonly c: 0.005;
    }, {
        readonly l: 0.2;
        readonly c: 0.018;
    }];
    readonly "elevation-surface": readonly [{
        readonly l: 0.985;
        readonly c: 0.003;
    }, {
        readonly l: 0.158;
        readonly c: 0.021;
    }];
    readonly "elevation-surface-sunken": readonly [{
        readonly l: 0.962;
        readonly c: 0.005;
    }, {
        readonly l: 0.13;
        readonly c: 0.018;
    }];
    readonly "elevation-surface-raised": readonly [{
        readonly l: 1;
        readonly c: 0;
    }, {
        readonly l: 0.192;
        readonly c: 0.018;
    }];
    readonly "elevation-surface-overlay": readonly [{
        readonly l: 1;
        readonly c: 0;
    }, {
        readonly l: 0.225;
        readonly c: 0.018;
    }];
    readonly "text-inverse": readonly [{
        readonly l: 1;
        readonly c: 0;
    }, {
        readonly l: 0.158;
        readonly c: 0.021;
    }];
};
export type ThemeNeutralToken = keyof typeof NEUTRALS;
export declare const themeNeutralTokens: ThemeNeutralToken[];
export interface DerivedTheme {
    /** A primária como foi configurada (normalizada) ou a de fábrica. */
    primary: string;
    /** O destaque do modo Escuro precisou mudar de luminosidade para atingir o contraste. */
    adjusted: boolean;
    brand: {
        light: BrandValues;
        dark: BrandValues;
    };
    neutrals: Record<ThemeNeutralToken, {
        light: string;
        dark: string;
    }>;
    /** Tom muito escuro da primária (barras, painéis) e o brilho das telas de entrada. */
    panel: {
        bg: string;
        glow: string;
    };
    /** `--chart-1..6`. */
    chart: string[];
}
/** Tema completo a partir da primária. Cor inválida ou `null` → a de fábrica. */
export declare function deriveTheme(value: string | null | undefined, options: DeriveThemeOptions): DerivedTheme;
/** As variáveis `--tema-*` do tema (nome → hex) e as `--chart-1..6`. */
export declare function themeVars(theme: DerivedTheme): Record<string, string>;
/**
 * Regra CSS com o tema, para o `<style>` do layout raiz (no servidor, a página já abre com as cores). `:root:root`
 * vence qualquer `:root` do app sem depender da ordem.
 */
export declare function themeCss(theme: DerivedTheme): string;
/** Para a prévia: o contraste do destaque de cada modo com o texto que fica sobre ele. */
export declare function themeContrast(theme: DerivedTheme): {
    light: number;
    dark: number;
};
/**
 * Ponte com o shadcn: os tokens que os componentes (do app e da central) esperam, como cores completas, nos dois
 * modos. O app usa `--color-primary: var(--primary)` no `@theme inline` do Tailwind (sem `hsl(...)`) e a variante
 * `dark` por `[data-theme="dark"]`. Vai no mesmo `<style>` do `themeCss`.
 */
export declare const THEME_BRIDGE_CSS: string;
export {};
