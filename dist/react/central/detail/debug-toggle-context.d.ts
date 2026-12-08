/**
 * Abaixo de `xl` não há espaço para a coluna de debug ao lado do formulário: o botão do título
 * abre os logs na janela (`IntegrationDebugDialog`), a mesma da lista de integrações.
 */
export declare const DEBUG_DIALOG_MEDIA_QUERY = "(max-width: 1279px)";
export interface IntegrationDebugToggle {
    /** Botão de logs disponível (o debug é sempre ativo; `false` só fora de uma integração configurável). */
    available: boolean;
    open: boolean;
    toggle: () => void;
    /** `id` da coluna de logs, para o `aria-controls` do botão. */
    panelId: string;
}
export declare const IntegrationDebugToggleProvider: import("react").Provider<IntegrationDebugToggle | null>;
/** Liga/desliga da visualização dos logs; `null` fora do editor da integração. */
export declare function useIntegrationDebugToggle(): IntegrationDebugToggle | null;
/** Integração cujos logs o botão do título mostra no lugar da própria página (a da aba hospedada ativa). */
export interface IntegrationDebugTarget {
    id: string;
    name: string;
    /** Quem pediu pode ver os logs dela. */
    available: boolean;
}
/** Uso interno: o editor da página entrega quem troca o alvo dos logs. */
export declare const IntegrationDebugTargetProvider: import("react").Provider<((target: IntegrationDebugTarget | null) => void) | null>;
/**
 * Integração hospedada como aba: enquanto montada, o botão de logs do título da página mostra os logs dela (coluna ao
 * lado no `xl`, janela abaixo); ao desmontar, volta para a integração da página. Fora do editor de uma página, não
 * faz nada.
 */
export declare function useHostedDebugTarget(target: IntegrationDebugTarget | null): void;
