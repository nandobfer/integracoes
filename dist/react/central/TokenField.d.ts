import type { PublicFieldDef } from "../../index";
/** 32 bytes aleatórios em hexadecimal (64 caracteres) — mesmo formato de `openssl rand -hex 32`. */
export declare function generateApiToken(): string;
interface TokenFieldProps {
    field: PublicFieldDef;
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
    /** Token atualmente salvo — gerar um novo exige confirmação só quando ele existe. */
    hasSavedValue: boolean;
}
/**
 * Token visível (entregue a clientes) com ações Copiar e Gerar novo token. O novo token só
 * passa a valer ao salvar o formulário.
 */
export declare function TokenField({ field, value, onChange, disabled, hasSavedValue }: TokenFieldProps): import("react").JSX.Element;
export {};
