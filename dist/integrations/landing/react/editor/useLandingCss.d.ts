import type { LandingDocument, LandingKitModel } from "../../document/definition";
/** CSS compilado no servidor para um documento: recompila com espera (400 ms) só quando a lista de classes muda. */
export declare function useLandingCss(doc: LandingDocument | null | undefined, model?: Pick<LandingKitModel, "secoes" | "blocos">): {
    css: string;
    invalidClasses: string[];
    failed: boolean;
};
