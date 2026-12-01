import type { LandingDocument, LandingKitModel } from "../document/definition";
/**
 * CSS compilado no servidor (SOMENTE servidor): o Tailwind 4 do app, com os tokens do tema dele (arquivo de entrada
 * do app), gera só as classes que o documento usa (tokens escolhidos no editor + classes dos slots). Resultado com
 * cache por hash (memória e o `LandingCssStore` do app). Classe que não gera estilo vira aviso.
 */
export interface LandingCssStore {
    get(hash: string): Promise<string | null>;
    put(hash: string, css: string): Promise<void>;
}
export interface LandingCssResult {
    hash: string;
    css: string;
    /** Classes dos slots que não geram estilo. */
    classesInvalidas: string[];
}
export interface LandingCssCompiler {
    compile(doc: LandingDocument): Promise<LandingCssResult>;
}
export interface LandingCssCompilerOptions {
    /** Arquivo CSS de entrada do app (importa `tailwindcss/theme.css`, `tailwindcss/utilities.css` e os tokens). */
    entry: string;
    /** Kit do app (blocos posicionados pela própria seção geram menos classes). */
    model?: Pick<LandingKitModel, "secoes" | "blocos">;
    /** Diretório de onde resolver o `tailwindcss` (padrão: a raiz do processo, onde fica o `node_modules` do app). */
    root?: string;
    store?: LandingCssStore;
}
/** Escopos: os tokens valem só dentro da página (`data-landing-doc`); as classes de um slot, só dentro dos slots. */
export declare const LANDING_DOC_SCOPE = ":where([data-landing-doc])";
export declare const LANDING_SLOT_SCOPE = ":where([data-landing-slot])";
/**
 * Restringe as utilidades geradas a um escopo (aninhamento CSS, sem mudar a especificidade). Sem isso, uma classe
 * comum vinda do documento (ex.: `flex` num slot) seria redeclarada DEPOIS das variantes do CSS do app (`md:hidden`) e
 * as venceria em qualquer elemento da página.
 */
export declare function scopeUtilities(css: string, scope: string): string;
/** Escapa o fechamento de `<style>` para o CSS ir inline no HTML do servidor. */
export declare const inlineSafeCss: (css: string) => string;
export declare function createLandingCssCompiler(options: LandingCssCompilerOptions): LandingCssCompiler;
