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
    /** Busca o valor salvo em texto claro ("Visualizar"); sem ele, só os pontos. */
    onReveal?: () => Promise<string>;
}
/**
 * Campo privado: o valor salvo fica mascarado. Quem edita substitui (novo valor, clicando no campo) ou limpa;
 * "Desfazer" volta a manter o atual. Com `onReveal`, o olho mostra o valor salvo (buscado na hora, auditado).
 */
export declare function SecretField({ field, state, action, onChange, disabled, encryptionAvailable, onReveal }: SecretFieldProps): import("react").JSX.Element;
export {};
