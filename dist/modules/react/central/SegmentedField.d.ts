import type { PublicFieldDef } from "../../index";
interface SegmentedFieldProps {
    field: PublicFieldDef;
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
}
/**
 * Campo `segmented`: opções em botões lado a lado (grupo de rádio acessível). O destaque da
 * opção ativa entra com fade/escala — sem `layoutId`, que já deixou esta página em branco.
 */
export declare function SegmentedField({ field, value, onChange, disabled }: SegmentedFieldProps): import("react").JSX.Element;
export {};
