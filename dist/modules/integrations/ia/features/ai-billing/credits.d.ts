import { CreditsBilling } from './schemas.js';
import 'zod';

/**
 * Créditos de uma chave (módulo PURO, OPE-203). Valem do início (ou da data em que o plano foi gravado) até a
 * validade, inclusive, e até se esgotarem: pela data manual "esgotado em" ou quando o custo de tabela somado do
 * Opex dentro da validade passa do valor de face (`autoExhaustedAt`, calculado no servidor). Fora disso, a chamada é
 * paga por uso (custo de tabela) e a tela avisa.
 */
type CreditsStatus = "valid" | "not-started" | "expired" | "exhausted";
interface CreditsState {
    status: CreditsStatus;
    /** Fração paga (`pago em US$ ÷ valor de face`); `null` quando o pago em R$ não tem cotação. */
    ratio: number | null;
}
/** Início efetivo dos créditos (`AAAA-MM-DD`). */
declare function creditsStartOf(billing: CreditsBilling & {
    setAt?: string;
}): string | null;
/**
 * Estado dos créditos num instante. `dateKey` é o dia do passo (Brasília); `paidUsdRate` é a PTAX do início, usada
 * quando o valor pago está em R$.
 */
declare function creditsStateAt(billing: CreditsBilling & {
    setAt?: string;
}, at: Date, dateKey: string, options?: {
    autoExhaustedAt?: Date | null;
    paidUsdRate?: number | null;
}): CreditsState;
/**
 * Instante em que o custo de tabela acumulado (passos em ordem cronológica) passa do valor de face; `null` se não
 * passou. O passo que cruza ainda é coberto pelos créditos; os seguintes não.
 */
declare function autoExhaustionAt(steps: readonly {
    at: Date;
    listUsd: number;
}[], faceValueUsd: number): Date | null;

export { type CreditsState, type CreditsStatus, autoExhaustionAt, creditsStartOf, creditsStateAt };
