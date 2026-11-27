import type { PublicFieldDef, PublicFieldValue } from "../../index";
interface PublicFieldProps {
    field: PublicFieldDef;
    value: PublicFieldValue | "";
    onChange: (value: PublicFieldValue | "") => void;
    disabled?: boolean;
}
/** Campo público do formulário de integração, desenhado conforme o `kind` do catálogo. */
export declare function PublicField({ field, value, onChange, disabled }: PublicFieldProps): import("react").JSX.Element;
export {};
