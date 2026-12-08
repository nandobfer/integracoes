import type { IntegrationDefinition } from "./definition";
import type { IntegrationSource, PublicFieldValue } from "./fields";
import type { IntegrationLogLevel, IntegrationLogLine } from "./log-format";
/**
 * `warn`: acessível com restrição (ex.: fonte em manutenção programada) — não é defeito. `untested`: a integração não
 * tem teste de conexão (estado neutro, nunca falha); calculado na leitura, nunca gravado.
 */
export type IntegrationHealthStatus = "ok" | "warn" | "error" | "unknown" | "untested";
/** Frase do estado sem teste de conexão (lista, detalhe e resposta do "Testar conexão"). */
export declare const INTEGRATION_UNTESTED_MESSAGE = "Esta integra\u00E7\u00E3o n\u00E3o tem teste de conex\u00E3o";
export interface IntegrationHealthDto {
    status: IntegrationHealthStatus;
    latencyMs?: number;
    message?: string;
    checkedAt?: string;
    source?: "manual" | "scheduler";
    /** Um teste está em andamento agora (em qualquer instância). */
    checking?: boolean;
}
/** Evento `status-updated` do realtime. No início traz só `checking: true`. */
export interface IntegrationStatusEvent {
    id: string;
    checking: boolean;
    health?: IntegrationHealthDto;
}
/**
 * O que quem pediu pode fazer na integração. Calculado pelo `permissions` do app no servidor (sem ele, tudo
 * liberado): sem `edit` o editor fica somente leitura; sem `reveal` o botão de visualizar segredo não aparece.
 */
export interface IntegrationCapabilities {
    edit: boolean;
    explore: boolean;
    test: boolean;
    logs: boolean;
    run: boolean;
    reveal: boolean;
}
/** Tudo liberado (app sem `permissions`, ex.: o Opex de um dono só). */
export declare const FULL_CAPABILITIES: IntegrationCapabilities;
export interface IntegrationListItemDto {
    id: string;
    name: string;
    description: string;
    /** Origem do adaptador: `library` (biblioteca) ou `app` (próprio do app). */
    source: IntegrationSource;
    /** Ícone declarado pela definição (nome registrado no provider ou URL de imagem). */
    icon?: string;
    health: IntegrationHealthDto;
    /** Integração-filha (ex.: provedor de IA): fora da lista principal, dentro da página da mãe. */
    parent?: string;
    /** Integração hospedada como aba da página da mãe (`hostTab` da definição): fora também da lista dos filhos. */
    hostTab?: string;
    /** Família (integrações criadas em tempo de execução, ex.: `ai-custom-provider`). */
    kind?: string;
    /** Caminho da página da integração (já com a base da central). */
    path: string;
    /** Campos obrigatórios preenchidos (não garante que a conexão funcione). */
    configured: boolean;
    /** Ações liberadas a quem pediu (ex.: testar e ver os logs pela lista). Ausente em respostas antigas: tudo liberado. */
    capabilities?: IntegrationCapabilities;
    /** A integração tem teste de conexão. Ausente em respostas antigas: tem. */
    testable?: boolean;
}
export type SecretSource = "db" | "env" | "none";
export interface IntegrationSecretStateDto {
    configured: boolean;
    source: SecretSource;
    /** Existe no banco mas não pôde ser descriptografado (chave trocada?). */
    unreadable: boolean;
}
export interface CronJobStateDto {
    jobId: string;
    nextRunAt?: string;
    lastRunAt?: string;
    lastFinishedAt?: string;
    lastStatus?: "ok" | "error" | null;
    lastError?: string | null;
    lastDurationMs?: number | null;
    running: boolean;
}
export interface IntegrationDetailDto {
    id: string;
    name: string;
    description: string;
    /** Definição pura da integração (inclusive das criadas em tempo de execução). */
    definition: IntegrationDefinition;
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
    /** Ações liberadas a quem pediu. Ausente em respostas antigas: tudo liberado. */
    capabilities?: IntegrationCapabilities;
    /** A integração tem teste de conexão. Ausente em respostas antigas: tem. */
    testable?: boolean;
}
/** Resposta de `POST /integrations/[id]/secrets/[key]/reveal`: o valor em texto claro e de onde veio. */
export interface RevealedSecretDto {
    value: string;
    source: Exclude<SecretSource, "none">;
}
/** Linha do stream NDJSON de `POST /integrations/[id]/test`. */
export type IntegrationTestEvent = {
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
export type { IntegrationLogLine };
