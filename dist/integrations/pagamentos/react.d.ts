import { type IntegrationClientAdapter } from "../../react/adapter";
import { type BillingEventDto, type PaymentsStatusDto } from "./index";
/** Chaves das consultas (o app pode invalidar as mesmas, ex.: o bloco de produtos dos planos). */
export declare const paymentsKeys: {
    all: readonly ["payments-admin"];
    status: () => readonly ["payments-admin", "status"];
    events: () => readonly ["payments-admin", "events"];
};
/** "dd/mm às HH:mm" no relógio de Brasília. */
export declare function formatDayTime(iso: string | Date): string;
export declare function usePaymentsStatus(): import("@tanstack/react-query").UseQueryResult<PaymentsStatusDto, Error>;
export declare function useBillingEvents(): import("@tanstack/react-query").UseQueryResult<BillingEventDto[], Error>;
/** Eventos do webhook e mudanças de registro chegam pelo canal privado da integração. */
export declare function usePaymentsRealtime(): void;
export declare function useRegisterWebhook(): import("@tanstack/react-query").UseMutationResult<{
    webhookUrl: string;
    avisoRemocao: string | null;
}, Error, void, unknown>;
export declare function useReprocessEvent(): import("@tanstack/react-query").UseMutationResult<{
    resultado: string;
    motivo: string | null;
}, Error, string, unknown>;
/**
 * Webhook do gateway: situação no modo em uso, "Registrar webhook" (a integração gera o segredo e registra pela API) e
 * "Registrar de novo" com confirmação. Sem endereço https público, o registro fica bloqueado com o motivo.
 */
export declare function PaymentsWebhookBlock({ status, readOnly }: {
    status: PaymentsStatusDto;
    readOnly: boolean;
}): import("react").JSX.Element;
/** As permissões que a chave de API precisa ter: lista fixa, exibida para quem configura. */
export declare function PaymentsPermissionsHint({ permissions }: {
    permissions: readonly string[];
}): import("react").JSX.Element;
/** Últimos 50 eventos do gateway: tipo, data, quem, resultado e motivo, com "Reprocessar" nos que falharam. */
export declare function PaymentsEventsList({ readOnly, noOwnerLabel }: {
    readOnly: boolean;
    noOwnerLabel?: string;
}): import("react").JSX.Element;
/** Webhook do gateway no modo em uso, as permissões da chave e os eventos recebidos. Gateway, modo e chaves ficam nos cards de campos. */
export declare function PaymentsSettingsCard({ readOnly, noOwnerLabel }: {
    readOnly?: boolean;
    noOwnerLabel?: string;
}): import("react").JSX.Element;
/** Adaptador de cliente: os cards do webhook e dos eventos abaixo dos campos. */
export declare function pagamentosClient(options?: {
    noOwnerLabel?: string;
}): IntegrationClientAdapter;
