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
