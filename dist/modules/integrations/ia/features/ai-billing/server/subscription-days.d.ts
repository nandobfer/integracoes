import { AiProviderKey } from '../../../ai/api-keys.js';
import '../../../../../core/definition.js';
import '../../../../../core/crons.js';
import '../../../../../core/schedule.js';
import '../../../../../core/fields.js';
import '../../../ai/errors.js';
import '../../../ai/key-rotation.js';

interface SubscriptionDayRow {
    date: string;
    total: number;
    partial: boolean;
}
interface SubscriptionAccountRead {
    account: string;
    keyIds: string[];
    unit: "usd" | "credits";
    days: SubscriptionDayRow[];
}
/** Id estável da assinatura a partir da assinatura de agrupamento (sem valores de uso). */
declare function accountIdOf(provider: string, signature: string): string;
/** OpenCode Go: agrupa pelo status do Console e lê o custo por dia (micro-cents → US$). */
declare function readGoSubscriptionDays(keys: readonly AiProviderKey[], nowMs?: number): Promise<SubscriptionAccountRead[]>;
/** Command Code: agrupa pela conta e lê os créditos usados por dia do ciclo atual. */
declare function readCommandCodeSubscriptionDays(keys: readonly AiProviderKey[], nowMs?: number): Promise<SubscriptionAccountRead[]>;
/** Grava (idempotente) as leituras; devolve quantos dias mudaram. */
declare function saveSubscriptionDays(provider: string, reads: readonly SubscriptionAccountRead[]): Promise<number>;
/** Rotina `ai-subscription-days`: lê e grava o uso diário das assinaturas com API de cota. */
declare function runSubscriptionDaysRoutine(): Promise<string>;

export { type SubscriptionAccountRead, type SubscriptionDayRow, accountIdOf, readCommandCodeSubscriptionDays, readGoSubscriptionDays, runSubscriptionDaysRoutine, saveSubscriptionDays };
