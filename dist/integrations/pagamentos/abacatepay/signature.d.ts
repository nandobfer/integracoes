import type { DeliveryHeaders } from "../types";
/**
 * Verificação da entrega do webhook do AbacatePay (`/pages/notificacoes/seguranca`):
 *
 * 1. Segredo: `X-Webhook-Secret` (ou `?webhookSecret=` na URL), comparado em tempo constante contra
 *    todos os segredos aceitos (o atual e, durante a troca, o anterior), sem retorno antecipado.
 * 2. Integridade: `X-Webhook-Signature` = HMAC-SHA256 em base64 do corpo BRUTO com a chave pública
 *    fixa do AbacatePay (a mesma para todas as contas; não é o segredo nem a chave `pk_`).
 */
export declare const ABACATEPAY_WEBHOOK_PUBLIC_KEY = "t9dXRhHHo3yDEj5pVDYz0frf7q6bMKyMRmxxCPIPp3RCplBfXRxqlC6ZpiWmOqj4L63qEaeUOtrCI8P0VMUgo6iIga2ri9ogaHFs0WIIywSMg0q7RmBfybe1E5XJcfC4IW3alNqym0tXoAKkzvfEjZxV6bE0oG2zJrNNYmUCKZyV0KZ3JS8Votf9EAWWYdiDkMkpbMdPggfh1EqHlVkMiTady6jOR3hyzGEHrIz2Ret0xHKMbiqkr9HS1JhNHDX9";
export declare function abacateSignatureOf(rawBody: Buffer): string;
export declare function receivedSecret(headers: DeliveryHeaders, url: string): string;
export declare function verifyAbacateDelivery(input: {
    rawBody: Buffer;
    headers: DeliveryHeaders;
    url: string;
    secrets: readonly string[];
}): boolean;
