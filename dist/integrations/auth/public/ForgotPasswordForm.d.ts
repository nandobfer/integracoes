import { type PasswordResetTexts } from "../password-reset-shared";
import { type PasswordResetApi, type PasswordResetSlots } from "./slots";
export declare const PASSWORD_RESET_REQUEST_ERROR = "N\u00E3o foi poss\u00EDvel enviar o pedido. Tente novamente.";
export interface ForgotPasswordFormProps {
    texts: PasswordResetTexts;
    api?: PasswordResetApi;
    slots?: Partial<PasswordResetSlots>;
    /** Tela de entrada (padrão `/sign-in`). */
    signInHref?: string;
}
/** Troca de estado (formulário ↔ pedido enviado), curta e sem movimento com movimento reduzido. */
export declare function useStepMotion(): {
    initial: {
        opacity: number;
        y?: undefined;
    };
    animate: {
        opacity: number;
        y?: undefined;
    };
    exit: {
        opacity: number;
        y?: undefined;
    };
    transition: {
        duration: number;
        ease?: undefined;
    };
} | {
    initial: {
        opacity: number;
        y: number;
    };
    animate: {
        opacity: number;
        y: number;
    };
    exit: {
        opacity: number;
        y: number;
    };
    transition: {
        duration: number;
        ease: "easeOut";
    };
};
/**
 * Tela "Esqueci minha senha": pede o e-mail e mostra sempre a mesma mensagem depois do pedido (cadastrado ou não). O
 * schema é o mesmo da rota. Erro de rede ou do servidor mostra a mensagem e permite tentar de novo.
 */
export declare function ForgotPasswordForm({ texts, api, slots, signInHref }: ForgotPasswordFormProps): import("react").JSX.Element;
