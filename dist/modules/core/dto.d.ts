import { IntegrationDefinition } from './definition.js';
import { IntegrationEnvironment, PublicFieldValue } from './fields.js';
import { IntegrationLogLevel } from './log-format.js';
export { IntegrationLogLine } from './log-format.js';
import './crons.js';
import './schedule.js';

/** `warn`: acessível com restrição (ex.: fonte em manutenção programada) — não é defeito. */
type IntegrationHealthStatus = "ok" | "warn" | "error" | "unknown";
interface IntegrationHealthDto {
    status: IntegrationHealthStatus;
    latencyMs?: number;
    message?: string;
    checkedAt?: string;
    source?: "manual" | "scheduler";
    /** Um teste está em andamento agora (em qualquer instância). */
    checking?: boolean;
}
/** Evento `status-updated` do realtime. No início traz só `checking: true`. */
interface IntegrationStatusEvent {
    id: string;
    checking: boolean;
    health?: IntegrationHealthDto;
}
interface IntegrationListItemDto {
    id: string;
    name: string;
    description: string;
    environment: IntegrationEnvironment;
    debugMode: boolean;
    health: IntegrationHealthDto;
    /** Integração-filha (ex.: provedor de IA): fora da lista principal, dentro da página da mãe. */
    parent?: string;
    /** Família (integrações criadas em tempo de execução, ex.: `ai-custom-provider`). */
    kind?: string;
    /** Caminho da página da integração (já com a base da central). */
    path: string;
    /** Campos obrigatórios preenchidos (não garante que a conexão funcione). */
    configured: boolean;
}
type SecretSource = "db" | "env" | "none";
interface IntegrationSecretStateDto {
    configured: boolean;
    source: SecretSource;
    /** Existe no banco mas não pôde ser descriptografado (chave trocada?). */
    unreadable: boolean;
}
interface CronJobStateDto {
    jobId: string;
    nextRunAt?: string;
    lastRunAt?: string;
    lastFinishedAt?: string;
    lastStatus?: "ok" | "error" | null;
    lastError?: string | null;
    lastDurationMs?: number | null;
    running: boolean;
}
interface IntegrationDetailDto {
    id: string;
    name: string;
    description: string;
    /** Definição pura da integração (inclusive das criadas em tempo de execução). */
    definition: IntegrationDefinition;
    environment: IntegrationEnvironment;
    debugMode: boolean;
    publicValues: Record<string, PublicFieldValue | null>;
    secrets: Record<string, IntegrationSecretStateDto>;
    encryptionKeyConfigured: boolean;
    stored: boolean;
    updatedAt?: string;
    updatedBy?: string;
    health: IntegrationHealthDto;
    /** Documentação Swagger (OpenAPI 3.x) cadastrada. */
    swaggerUrl: string | null;
    /** Documentação servida pelo próprio app: URL automática e travada. */
    swaggerUrlManaged?: boolean;
    /** Resumo da autenticação que o explorador injeta; `null` = sem adaptador. */
    explorerAuth: string | null;
    cronStates?: CronJobStateDto[];
}
/** Linha do stream NDJSON de `POST /integrations/[id]/test`. */
type IntegrationTestEvent = {
    type: "log";
    level: IntegrationLogLevel;
    message: string;
    ts: string;
} | {
    type: "result";
    ok: boolean;
    latencyMs: number;
    message: string;
    ts: string;
};

export type { CronJobStateDto, IntegrationDetailDto, IntegrationHealthDto, IntegrationHealthStatus, IntegrationListItemDto, IntegrationSecretStateDto, IntegrationStatusEvent, IntegrationTestEvent, SecretSource };
