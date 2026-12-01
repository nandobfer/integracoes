import type { IntegrationsActor } from "../../../server/runtime";
import { type ModuleFallbackLogger } from "../../shared/module-log";
import { type LandingDocument, type LandingKitModel } from "../document/definition";
import { type LandingOp } from "../document/ops";
import { type LandingAbilities, type LandingDraftDto, type LandingDraftPatchInput, type LandingDraftPatchResult, type LandingDraftSummaryDto, type LandingHistoryAction } from "../editor-contract";
import type { LandingCssCompiler } from "./css";
import type { LandingLockStore } from "./locks";
import type { LandingFileStore } from "./files";
import type { LandingAiOptions } from "./ai";
/**
 * Rascunho único da Landing Page no servidor (SOMENTE servidor): criado na primeira leitura a partir da vigente (ou do
 * conteúdo de fábrica), alterado por operações validadas (permissão, regras da página, schema estrito e sanitizador
 * dos slots) e gravado por compare-and-set na `revisao`. O evento de tempo real só sai depois de gravar, com o mínimo
 * (`revisao` e os ids atingidos): quem está no editor relê o rascunho.
 */
export interface StoredLandingHistoryEntry {
    em: Date | string;
    por: string;
    acao: LandingHistoryAction;
    descricao: string;
    pedido?: string | null;
}
export interface StoredLandingDraft {
    documento: unknown;
    revisao: number;
    baseVersao: number;
    atualizadoEm: Date | string;
    atualizadoPor: string;
    historico: StoredLandingHistoryEntry[];
}
export interface LandingDraftStore {
    get(): Promise<StoredLandingDraft | null>;
    /** Cria o rascunho (`false` quando outro já criou). */
    create(record: StoredLandingDraft): Promise<boolean>;
    /** Grava se a revisão gravada ainda for `expected` (`false` = outra gravação ganhou). */
    replace(expected: number, record: StoredLandingDraft): Promise<boolean>;
}
export interface LandingEditorServerOptions {
    model: LandingKitModel;
    drafts: LandingDraftStore;
    /** O que quem fez a requisição pode fazer (as chaves do app). */
    abilities(request: Request, actor: IntegrationsActor): Promise<LandingAbilities>;
    css?: LandingCssCompiler;
    /** Arquivos (imagens dos blocos e anexos da IA). */
    files?: LandingFileStore;
    /** Agentes de IA (Designer de bloco e Designer da página). */
    ai?: LandingAiOptions;
    /** Travas dos elementos (edição simultânea). Sem elas, não há trava. */
    locks?: LandingLockStore;
    /** Entidade da auditoria do rascunho (padrão `LandingRascunho`). */
    draftAuditEntity?: string;
}
export declare const LANDING_HISTORY_MAX = 200;
export interface LandingEditorDeps {
    editor: LandingEditorServerOptions;
    /** Vigente (número e documento normalizado) ou o de fábrica (versão 0). */
    current(): Promise<{
        versao: number;
        documento: LandingDocument;
    }>;
    names(ids: string[]): Promise<Map<string, string>>;
    logger?: ModuleFallbackLogger;
}
export declare function requireAbility(deps: LandingEditorDeps, request: Request, actor: IntegrationsActor, ability: keyof LandingAbilities): Promise<LandingAbilities>;
export declare function publishEditorEvent(deps: LandingEditorDeps, event: string, payload: Record<string, unknown>): Promise<void>;
/** Documento gravado → documento atual (migrado e validado); inválido vira o conteúdo de fábrica, com aviso. */
export declare function readStoredDocument(deps: LandingEditorDeps, stored: unknown): LandingDocument;
export declare function toDraftDto(deps: LandingEditorDeps, record: StoredLandingDraft): Promise<LandingDraftDto>;
export declare function getLandingDraft(deps: LandingEditorDeps, actorId: string): Promise<LandingDraftDto>;
/** Valida o documento resultante (regras + schema + slots). Lança 422 com a mensagem para a pessoa. */
export declare function validateDraftDocument(model: LandingKitModel, next: LandingDocument, changedSlots?: Iterable<string>): LandingDocument;
export interface PatchOptions {
    /** Conferência extra antes de gravar (travas). Lança `DomainError` para recusar. */
    guard?(doc: LandingDocument, ops: readonly LandingOp[]): Promise<void>;
    historyAction?: LandingHistoryAction;
    pedido?: string | null;
    auditAction?: string;
}
/**
 * Aplica as operações no rascunho gravado e grava. Ordem: permissão (quem chama) → operações → regras e schema →
 * slots → guarda (travas) → gravação → histórico/auditoria → evento. Nada é gravado nem publicado antes das guardas.
 */
export declare function patchLandingDraft(deps: LandingEditorDeps, input: LandingDraftPatchInput, actor: IntegrationsActor, options?: PatchOptions): Promise<LandingDraftPatchResult>;
/**
 * Troca o rascunho inteiro (restaurar uma versão, descartar, depois de publicar). Com `revisao`, só troca se o rascunho
 * gravado ainda estiver nessa revisão (CAS no banco): nada editado depois dela é apagado (409 `DRAFT_CHANGED`).
 */
export declare function resetLandingDraft(deps: LandingEditorDeps, input: {
    documento: LandingDocument;
    baseVersao?: number;
    acao: LandingHistoryAction;
    descricao: string;
    revisao?: number;
}, actor: IntegrationsActor): Promise<LandingDraftDto>;
/** Depois de publicar: o rascunho continua o mesmo, com a nova versão como base e a publicação no histórico. */
export declare function markDraftPublished(deps: LandingEditorDeps, versao: number, resumo: string, actor: IntegrationsActor): Promise<void>;
/**
 * Registra no histórico do rascunho algo que não muda o documento (ex.: o desfecho de um pedido à IA). A `revisao` não
 * muda: quem está editando não recebe 409 por causa disso. Sem rascunho ainda, nada é registrado.
 */
export declare function appendLandingHistory(deps: LandingEditorDeps, entry: Omit<StoredLandingHistoryEntry, "em">): Promise<void>;
export declare function landingDraftSummary(deps: LandingEditorDeps, actorId: string): Promise<LandingDraftSummaryDto>;
