import type { PaymentGateway, PaymentWebhookCodec } from "../gateway";
import type { GatewayMode } from "../types";
import { type AbacateFetch } from "./client";
/**
 * Adapter AbacatePay (API v2) do contrato `PaymentGateway`. Único lugar com nomes de campo, rotas e
 * regras do provedor; as fontes de cada regra estão em `aicontext/modules/payments.md`.
 */
/** Eventos assinados pelo webhook do app (só assinatura; `checkout.*` seria duplicado). */
export declare const ABACATEPAY_WEBHOOK_EVENTS: readonly ["subscription.completed", "subscription.trial_started", "subscription.renewed", "subscription.payment_failed", "subscription.plan_changed", "subscription.cancelled"];
/** Modo pela chave: `abc_dev_…` = Modo Teste, `abc_prod_…` = produção. */
export declare function abacateModeFromKey(apiKey: string): GatewayMode | null;
export declare function createAbacatePayGateway(apiKey: string, modo: GatewayMode, fetcher?: AbacateFetch): PaymentGateway;
export declare const abacatePayWebhookCodec: PaymentWebhookCodec;
