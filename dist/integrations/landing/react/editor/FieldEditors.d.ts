import type { LandingBlock, LandingFieldDef } from "../../document/definition";
/** Passos de um campo de tamanho que valem na seção do bloco. */
export declare function sizeOptionsFor(def: Extract<LandingFieldDef, {
    kind: "tamanho";
}>, sectionType: string | null): readonly import("../..").LandingSizeOption[];
export declare function FieldEditor({ block, def, base, disabled }: {
    block: LandingBlock;
    def: LandingFieldDef;
    base: string;
    disabled: boolean;
}): import("react").JSX.Element | null;
