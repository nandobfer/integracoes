/**
 * Tipos internos do contrato de gateway de pagamento.
 *
 * Nada aqui conhece o provedor: nomes de campo, envelope, nomes de evento e regras do AbacatePay
 * ficam só em `pagamentos/abacatepay/`. Telas e serviços do app usam estes tipos.
 */
export const PAYMENT_GATEWAY_IDS = ["abacatepay"];
