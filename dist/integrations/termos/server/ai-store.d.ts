import type { LegalAiStore, LegalAiUpdateGuard } from "./ai";
/** Filtro da guarda (status, turno e revisão) para a gravação condicional. */
export declare function legalAiGuardFilter(guard?: LegalAiUpdateGuard): Record<string, unknown>;
export declare function mongooseLegalAiStore(): LegalAiStore;
