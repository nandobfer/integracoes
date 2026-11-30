import type { LandingBlock, LandingFieldDef } from "../../document/model";
export declare function FieldEditor({ block, def, base, disabled }: {
    block: LandingBlock;
    def: LandingFieldDef;
    base: string;
    disabled: boolean;
}): import("react").JSX.Element | null;
