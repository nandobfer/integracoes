import { type InviteTexts } from "../invite-shared";
import { type PasswordResetApi, type PasswordResetSlots } from "./slots";
export declare const INVITE_ACCEPT_ERROR = "N\u00E3o foi poss\u00EDvel definir a senha. Tente novamente.";
export declare const INVITE_VERIFY_ERROR = "N\u00E3o foi poss\u00EDvel conferir o convite. Tente novamente.";
export interface AcceptInviteFormProps {
    /** Token do link (`?token=`); sem ele, o convite é inválido. */
    token: string | null;
    texts: InviteTexts;
    passwordMinLength?: number;
    api?: PasswordResetApi;
    /** As mesmas peças do "Esqueci minha senha". */
    slots?: Partial<PasswordResetSlots>;
    signInHref?: string;
}
/**
 * Tela do convite: confere o link antes de mostrar o formulário (inválido ou expirado mostra a mensagem configurada),
 * define a senha com o mesmo schema da rota e, no fim, leva à entrada. Link usado no meio do caminho cai no estado
 * inválido.
 */
export declare function AcceptInviteForm({ token, texts, passwordMinLength, api, slots, signInHref }: AcceptInviteFormProps): import("react").JSX.Element;
