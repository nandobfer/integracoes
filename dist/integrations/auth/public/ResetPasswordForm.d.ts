import { type PasswordResetTexts } from "../password-reset-shared";
import { type PasswordResetApi, type PasswordResetSlots } from "./slots";
export declare const PASSWORD_RESET_CONFIRM_ERROR = "N\u00E3o foi poss\u00EDvel redefinir a senha. Tente novamente.";
export declare const PASSWORD_RESET_VERIFY_ERROR = "N\u00E3o foi poss\u00EDvel conferir o link. Tente novamente.";
export interface ResetPasswordFormProps {
    /** Token do link (`?token=`); sem ele, o link é inválido. */
    token: string | null;
    texts: PasswordResetTexts;
    passwordMinLength?: number;
    api?: PasswordResetApi;
    slots?: Partial<PasswordResetSlots>;
    signInHref?: string;
    forgotHref?: string;
}
/**
 * Tela de nova senha: confere o link antes de mostrar o formulário (inválido ou expirado mostra "Pedir um novo link"),
 * redefine com o mesmo schema da rota e, no fim, leva à entrada. Link usado no meio do caminho cai no estado inválido.
 */
export declare function ResetPasswordForm({ token, texts, passwordMinLength, api, slots, signInHref, forgotHref }: ResetPasswordFormProps): import("react").JSX.Element;
