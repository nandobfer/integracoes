import type { ZodError, ZodType } from "zod";
import { DomainError } from "../core/errors";
import { type AuditAction } from "./runtime";
import type { HttpMethod, IntegrationRoute, IntegrationRouteContext } from "./adapter";
/**
 * Serviços centrais injetados pelo app, com a forma que o código da central usa: banco (`dbConnect`),
 * auditoria (`recordAudit`), logger estruturado (`logger`/`loggerFor`), eventos de tela
 * (`publishAppEvent`) e o ator de sistema. Tudo delega às dependências de `createIntegrationsServer`.
 */
export declare const dbConnect: () => Promise<void>;
export declare const AcaoAuditoria: {
    readonly CRIAR: "CRIAR";
    readonly ATUALIZAR: "ATUALIZAR";
    readonly EXCLUIR: "EXCLUIR";
    readonly IMPORTAR: "IMPORTAR";
    readonly EXECUTAR: "EXECUTAR";
};
export interface RecordAuditInput {
    userId: string;
    entidade: string;
    entidadeId: string;
    acao: AuditAction;
    antes?: Record<string, unknown>;
    depois?: Record<string, unknown>;
}
/** Registra um evento de auditoria. Nunca lança: falha de auditoria é logada e não derruba a operação. */
export declare function recordAudit(input: RecordAuditInput): Promise<void>;
type LogFn = (obj: unknown, msg?: string) => void;
export interface ScopedLogger {
    info: LogFn;
    warn: LogFn;
    error: LogFn;
    debug: LogFn;
}
/** Logger filho com contexto (ex.: `userId`, `integrationId`). */
export declare function loggerFor(bindings: Record<string, unknown>): ScopedLogger;
/** Logger do app (o injetado). */
export declare const logger: ScopedLogger;
/** Publica um evento de tela (canal geral do app). Nunca lança. */
export declare function publishAppEvent(event: string, payload: Record<string, unknown>): Promise<void>;
/** Executa `task` depois de a resposta sair (`afterResponse` do app); erros só vão para o log. */
export declare function runAfterResponse(label: string, task: () => Promise<unknown>): void;
/** Ator das gravações feitas pelo próprio sistema (rotinas, registros automáticos). */
export declare function systemActorId(): string;
export { DomainError } from "../core/errors";
/** `DomainError` desta biblioteca ou de mesmo formato vindo do app (`name` + `status` numérico). */
export declare function isDomainError(error: unknown): error is DomainError;
export declare function okResponse<T>(data: T, init?: ResponseInit): Response;
export declare function failResponse(status: number, error: string, code?: string, details?: unknown): Response;
export declare function validationErrorResponse(error: ZodError): Response;
/** Lê e valida o corpo JSON com o schema Zod; devolve a resposta 400 pronta em caso de erro. */
export declare function parseBody<T>(req: Request, schema: ZodType<T>): Promise<{
    ok: true;
    data: T;
} | {
    ok: false;
    response: Response;
}>;
/**
 * Rota de adaptador com o mesmo tratamento das rotas do app: `DomainError` vira a resposta
 * padronizada; qualquer outro erro é logado e vira 500.
 */
export declare function route(method: HttpMethod, path: string, handler: (context: IntegrationRouteContext) => Promise<Response>, options?: Omit<IntegrationRoute, "method" | "path" | "handler">): IntegrationRoute;
