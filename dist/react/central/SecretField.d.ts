import type { SecretFieldDef } from "../../index";
import type { SecretAction } from "../../core/schemas";
import type { IntegrationSecretStateDto } from "../../core/dto";
interface SecretFieldProps {
    field: SecretFieldDef;
    state: IntegrationSecretStateDto;
    action: SecretAction | undefined;
    onChange: (action: SecretAction | undefined) => void;
    disabled?: boolean;
    encryptionAvailable: boolean;
}
/**
 * Campo privado somente-escrita: o valor salvo nunca volta ao navegador. O administrador
 * pode apenas substituir (novo valor) ou limpar; "Desfazer" volta a manter o atual.
 */
export declare function SecretField({ field, state, action, onChange, disabled, encryptionAvailable }: SecretFieldProps): import("react").JSX.Element;
export {};
