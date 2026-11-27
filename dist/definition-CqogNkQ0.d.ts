/**
 * Agendamento amigável dos crons.
 *
 * Em vez de expressões cron (`30 20 * * *`), o administrador escolhe um tipo e preenche
 * campos legíveis. Todos os horários são interpretados no fuso de Brasília, mesmo com o
 * processo rodando em `TZ=UTC` (ver `ecosystem.config.js`). Módulo puro: usado pelo
 * scheduler no servidor e pelo editor na tela.
 */
declare const SCHEDULE_TIMEZONE = "America/Sao_Paulo";
type Schedule = {
    type: "interval";
    minutes: number;
}
/** Intervalo em segundos (só Integrações › Crons, mínimo `MIN_INTERVAL_SECONDS`); rodado pelo tick rápido. */
 | {
    type: "interval";
    seconds: number;
} | {
    type: "daily";
    time: string;
} | {
    type: "weekly";
    days: number[];
    time: string;
} | {
    type: "monthly";
    day: number;
    time: string;
};
type ScheduleType = Schedule["type"];
declare const SCHEDULE_TYPE_LABELS: Record<ScheduleType, string>;
/** Índice = `Date#getDay()` (0 = domingo). */
declare const WEEKDAY_LABELS: readonly ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
declare const WEEKDAY_SHORT_LABELS: readonly ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
/** Limites do intervalo em segundos (o tick rápido do agendador roda a cada 10 s). */
declare const MIN_INTERVAL_SECONDS = 10;
declare const MAX_INTERVAL_SECONDS = 3600;
/** O agendamento é um intervalo em segundos (`{ type: "interval", seconds }`). */
declare function isSecondsSchedule(schedule: Schedule): schedule is {
    type: "interval";
    seconds: number;
};
/** Duração do intervalo em ms; `null` quando o agendamento não é um intervalo. */
declare function intervalMs(schedule: Schedule): number | null;
declare function isValidTime(time: string): boolean;
/** Mensagem de erro em pt-BR, ou `null` quando o agendamento é válido. */
declare function validateSchedule(schedule: Schedule): string | null;
/** Instante UTC que corresponde à data/hora de parede informada no fuso de Brasília. */
declare function zonedWallTimeToDate(year: number, month: number, day: number, hour: number, minute: number): Date;
/**
 * Primeiro instante ESTRITAMENTE posterior a `from` em que o agendamento dispara.
 *
 * Intervalos são alinhados a uma grade fixa desde a época Unix, e não ao horário da última
 * execução: com várias instâncias calculando independentemente, todas chegam ao mesmo
 * `nextRunAt`, e um atraso de execução não acumula deriva.
 */
declare function nextRunAt(schedule: Schedule, from: Date): Date;
declare function describeSchedule(schedule: Schedule): string;
/** Chave estável do agendamento: quando muda, o scheduler recalcula o `nextRunAt`. */
declare function scheduleSignature(schedule: Schedule): string;

/**
 * Rotinas do agendador interno (integração Crons). Cada rotina interna é DECLARADA por um adaptador
 * (`jobs` da parte de servidor + `cronJobs` da definição pura); a tela só liga, desliga e ajusta o
 * agendamento. As capacidades (`scope`, `retentionDays`, integração ativável) vêm da declaração da
 * rotina, nunca de ids fixos no núcleo.
 */
type CronJobKind = "http" | "internal";
/** Escopo de varredura das rotinas que aceitam escolher (`capabilities.scope`). */
type CronJobScope = "pending" | "all";
interface CronJobConfig {
    id: string;
    label: string;
    kind: CronJobKind;
    /** Somente `http`: rota da própria aplicação chamada com `Bearer CRON_SECRET`. */
    path?: string;
    schedule: Schedule;
    enabled: boolean;
    /** Somente rotinas com `capabilities.scope`. `pending` = só o que falta/está desatualizado. */
    scope?: CronJobScope;
    /** Somente rotinas com `capabilities.retentionDays`: dias sem interação (X). */
    retentionDays?: number;
}
interface CronJobCapabilities {
    /** A rotina deixa escolher o escopo (`scope`); `help` explica as opções na tela. */
    readonly scope?: boolean | {
        readonly help: string;
    };
    /** A rotina aceita `retentionDays` (limpezas por dias sem interação); `help` explica a regra na tela. */
    readonly retentionDays?: boolean | {
        readonly help: string;
    };
    /** Rotina de uma integração ativável (campo `active`): some de Crons com ela desativada. */
    readonly integration?: string;
}
/** Rotina interna declarada por um adaptador: o padrão (como aparece em Crons) + as capacidades. */
interface CronJobDeclaration {
    readonly job: CronJobConfig;
    readonly capabilities?: CronJobCapabilities;
}
/** Dias sem interação padrão das rotinas de limpeza. */
declare const DEFAULT_SESSION_RETENTION_DAYS = 30;
declare const SESSION_RETENTION_DAYS_MIN = 1;
declare const SESSION_RETENTION_DAYS_MAX = 3650;
/** Dias efetivos da rotina (`retentionDays` salvo ou o padrão). */
declare function jobRetentionDays(job: Pick<CronJobConfig, "retentionDays">): number;
/** Opções de escopo da rotina (`scope`). */
declare const CRON_JOB_SCOPE_OPTIONS: readonly [{
    readonly value: "pending";
    readonly label: "Só pendentes";
}, {
    readonly value: "all";
    readonly label: "Todas";
}];
/** Id da rotina nativa de verificação de status das integrações. */
declare const HEALTH_CHECK_JOB_ID = "integrations-health-check";
declare const DEFAULT_SCOPE_HELP = "\u201CS\u00F3 pendentes\u201D processa apenas o que falta ou est\u00E1 desatualizado; \u201CTodas\u201D reprocessa todo o escopo.";
declare const DEFAULT_RETENTION_HELP = "Remove o que est\u00E1 sem intera\u00E7\u00E3o h\u00E1 esse n\u00FAmero de dias.";
/** Texto de ajuda de uma capacidade (o declarado ou o padrão). */
declare function capabilityHelp(capability: boolean | {
    readonly help: string;
} | undefined, fallback: string): string;

/**
 * Campos de uma integração: públicos (visíveis e editáveis na tela) e privados (segredos cifrados).
 * Módulo PURO: a tela usa as mesmas definições para desenhar o formulário e o servidor para validar,
 * resolver padrões e decidir o que cifrar.
 */

type IntegrationEnvironment = "interno" | "externo";
declare const INTEGRATION_ENVIRONMENT_LABELS: Record<IntegrationEnvironment, string>;
/**
 * `token`: texto visível com ações Copiar e Gerar novo token (ex.: token entregue a clientes).
 * `textarea`: texto longo (até 2000 caracteres). `select`: um dos `options` em lista suspensa.
 * `segmented`: um dos `options` em botões lado a lado (poucas opções, ex.: Cluster | Host).
 */
type PublicFieldKind = "text" | "url" | "number" | "boolean" | "token" | "textarea" | "select" | "segmented" | "cron-jobs";
/**
 * Card que desenha o campo. Sem grupo, o campo aparece em "Campos públicos"/"Campos privados".
 * `card`: campo gravado SOMENTE pela rota de um card próprio da integração — fica fora do
 * detalhe e do PATCH genérico.
 */
type FieldGroup = "card";
interface FieldOption {
    readonly value: string;
    readonly label: string;
}
/** Campo exibido (e exigido) só quando outro campo público tem o valor indicado. */
interface FieldCondition {
    readonly field: string;
    readonly equals: string;
}
type PublicFieldValue = string | number | boolean | CronJobConfig[];
interface PublicFieldDef {
    readonly key: string;
    readonly label: string;
    readonly description?: string;
    readonly kind: PublicFieldKind;
    /** Variáveis de ambiente legadas, em ordem de preferência. */
    readonly env?: readonly string[];
    readonly defaultValue?: PublicFieldValue;
    readonly placeholder?: string;
    readonly unit?: string;
    readonly min?: number;
    readonly max?: number;
    readonly required?: boolean;
    /** Somente `select` e `segmented`. */
    readonly options?: readonly FieldOption[];
    readonly group?: FieldGroup;
    /**
     * Sem condição, o campo sempre aparece. Com condição, some da tela quando ela não vale e o
     * valor salvo é preservado (volta a valer quando a condição volta a ser verdadeira).
     */
    readonly visibleWhen?: FieldCondition;
    /** Somente `url`: aceita só a origem (`esquema://host:porta`), sem caminho. */
    readonly urlOriginOnly?: boolean;
    /**
     * Somente `url`: endereços do navegador para o Pusher/Soketi, um ou mais (separados por vírgula),
     * cada um com caminho opcional; o cliente usa o que combina com o host da página.
     */
    readonly pusherClientUrls?: boolean;
}
interface SecretFieldDef {
    readonly key: string;
    readonly label: string;
    readonly description?: string;
    readonly env?: readonly string[];
    readonly required?: boolean;
    readonly group?: FieldGroup;
    /** Valor de várias linhas (ex.: chave privada SSH): a tela usa área de texto mascarada. */
    readonly multiline?: boolean;
    /**
     * Segredo resolvido do **chaveiro** da integração (várias chaves nomeadas, a principal),
     * não de `secretValues`. Gerenciado só pelas rotas de chaves; o PATCH genérico o recusa.
     */
    readonly keyRing?: boolean;
    /**
     * Gravado SOMENTE pela configuração automática da própria integração (ex.: token emitido pelo
     * app): fica fora do PATCH genérico e da tela de segredos. Equivale a `group: "card"` sem card.
     */
    readonly managed?: boolean;
    /** Obrigatório só quando um campo público tem o valor indicado. */
    readonly requiredWhen?: FieldCondition;
}
/** Campos gravados só pela rota do próprio card ou pela configuração automática (fora do detalhe e do PATCH genérico). */
declare const isCardManagedField: (field: {
    group?: FieldGroup;
    managed?: boolean;
}) => boolean;
declare function isConditionMet(condition: FieldCondition | undefined, fields: readonly PublicFieldDef[], values: Record<string, unknown>): boolean;
/** O campo aparece (e vale) com os valores informados? */
declare function isPublicFieldVisible(field: PublicFieldDef, fields: readonly PublicFieldDef[], values: Record<string, unknown>): boolean;
/**
 * Campo condicional obrigatório que ficaria vazio com os valores informados. Só olha campos com
 * `visibleWhen` e só quando a mudança (`touched`) toca o campo ou o seu controlador — assim trocar
 * o modo sem preencher o campo exigido é recusado, sem travar edições alheias em configurações
 * antigas.
 */
declare function findMissingConditionalField(fields: readonly PublicFieldDef[], values: Record<string, unknown>, touched: readonly string[]): PublicFieldDef | undefined;

/**
 * Contrato de adaptador — parte PURA (serializável, usada pela tela e pelo servidor).
 *
 * Toda integração, da biblioteca ou do app, é descrita por este mesmo formato. A parte de servidor
 * (`defineIntegrationServer`, em `@nandobfer/integracoes/server`) e a de cliente
 * (`defineIntegrationClient`, em `@nandobfer/integracoes/react`) completam o adaptador pelo `id`
 * (ou pelo `kind`, nas integrações criadas em tempo de execução).
 */
/** Explorador da documentação: campo público com a URL base; a autenticação é montada no servidor. */
interface ExplorerAdapterDef {
    /** Campo público com a URL base; `"internal"` usa a URL interna da própria aplicação. */
    readonly baseUrlField: string;
    /** Usa só a origem do campo (ex.: a URL salva aponta para um endpoint específico). */
    readonly originOnly?: boolean;
    /** Resumo exibido no explorador (nunca o valor da credencial). */
    readonly authLabel: string;
}
/** `baseUrlField` especial: URL interna da aplicação. */
declare const EXPLORER_INTERNAL_BASE_URL = "internal";
/** Chaves de permissão opacas (o app decide o que significam; ex.: chaves do perfix no Zaturno). */
interface IntegrationPermissions {
    readonly view?: string;
    readonly edit?: string;
    readonly explore?: string;
    readonly test?: string;
    readonly logs?: string;
}
type IntegrationStatusKind = "active" | "in-development";
interface IntegrationDefinition {
    readonly id: string;
    /** Família da integração (ex.: `ai-custom-provider`): liga a parte de cliente às integrações criadas em tempo de execução. */
    readonly kind?: string;
    readonly name: string;
    /** Uma linha, curta — a tabela trunca o excedente. */
    readonly description: string;
    readonly defaultEnvironment: IntegrationEnvironment;
    /** `in-development`: só a linha informativa na lista, sem configuração, teste, debug nem ações. */
    readonly status?: IntegrationStatusKind;
    /**
     * Integração-filha: some da lista principal e aparece dentro da página da mãe (ex.: provedores
     * de IA dentro de "Inteligência Artificial"). O voltar da página leva à mãe.
     */
    readonly parent?: string;
    /** Caminho próprio, relativo à base da central (ex.: `ia/gemini`, `clientes`). Padrão: o `id`. */
    readonly path?: string;
    /** Caminhos antigos, relativos à base, que redirecionam para `path` (ex.: `orcamentos`). */
    readonly legacyPaths?: readonly string[];
    readonly explorer?: ExplorerAdapterDef;
    /** Documentação servida pela própria aplicação: caminho relativo à URL interna (travada na tela). */
    readonly managedSwaggerPath?: string;
    /** Documentação padrão publicada pelo serviço externo: campo com a URL base + caminho (editável). */
    readonly defaultSwagger?: {
        readonly baseUrlField: string;
        readonly path: string;
    };
    /** Variáveis legadas que ligavam o debug antes da tela. */
    readonly debugEnv?: readonly string[];
    /** Pusher não retransmite os próprios logs de debug (recursão). */
    readonly streamsDebugOverPusher: boolean;
    readonly publicFields: readonly PublicFieldDef[];
    readonly secretFields: readonly SecretFieldDef[];
    readonly permissions?: IntegrationPermissions;
    /** Rotinas internas que esta integração declara para o agendador (aparecem em Crons). */
    readonly cronJobs?: readonly CronJobDeclaration[];
}
declare function defineIntegration<const D extends IntegrationDefinition>(definition: D): D;
/** Acrescenta ou troca partes de uma definição existente (ex.: campos extras de um app), sem copiá-la. */
declare function extendDefinition<D extends IntegrationDefinition>(definition: D, extension: Partial<Omit<IntegrationDefinition, "id">>): D;
/** Ativável: tem o campo público `active`. Desativada, fica fora do teste periódico e das suas rotinas. */
declare function isActivatable(definition: Pick<IntegrationDefinition, "publicFields">): boolean;
/** URL da documentação padrão (`defaultSwagger`) a partir dos valores públicos; `undefined` sem a URL base. */
declare function defaultSwaggerUrl(definition: Pick<IntegrationDefinition, "defaultSwagger">, values: Record<string, unknown>): string | undefined;
/** Descrição do campo "Documentação Swagger (OpenAPI)", comum a todas as integrações. */
declare const SWAGGER_URL_DESCRIPTION = "URL de uma documenta\u00E7\u00E3o OpenAPI 3.x (JSON): a especifica\u00E7\u00E3o (ex.: /openapi.json) ou a p\u00E1gina do Swagger UI que a publica (ex.: /docs). Outros formatos n\u00E3o s\u00E3o aceitos.";
declare function integrationDebugChannel(id: string): string;
declare const INTEGRATION_DEBUG_CHANNEL_PREFIX = "private-integration-";
declare const INTEGRATION_DEBUG_EVENT = "debug-log";
/**
 * Início/fim de um teste de conexão (manual ou automático), no mesmo canal privado do debug.
 * Payload: `IntegrationStatusEvent`.
 */
declare const INTEGRATION_STATUS_EVENT = "status-updated";
/** Identificador de uma integração (livre: cada app registra os seus). */
type IntegrationId = string;
/** Sinônimo de `IntegrationDefinition`. */
type IntegrationDef = IntegrationDefinition;

export { isValidTime as $, type Schedule as A, type ScheduleType as B, CRON_JOB_SCOPE_OPTIONS as C, DEFAULT_RETENTION_HELP as D, EXPLORER_INTERNAL_BASE_URL as E, type FieldCondition as F, type SecretFieldDef as G, HEALTH_CHECK_JOB_ID as H, INTEGRATION_DEBUG_CHANNEL_PREFIX as I, WEEKDAY_SHORT_LABELS as J, capabilityHelp as K, defaultSwaggerUrl as L, MAX_INTERVAL_SECONDS as M, defineIntegration as N, describeSchedule as O, type PublicFieldDef as P, extendDefinition as Q, findMissingConditionalField as R, SCHEDULE_TIMEZONE as S, integrationDebugChannel as T, intervalMs as U, isActivatable as V, WEEKDAY_LABELS as W, isCardManagedField as X, isConditionMet as Y, isPublicFieldVisible as Z, isSecondsSchedule as _, type CronJobCapabilities as a, jobRetentionDays as a0, nextRunAt as a1, scheduleSignature as a2, validateSchedule as a3, zonedWallTimeToDate as a4, type CronJobConfig as b, type CronJobDeclaration as c, type CronJobKind as d, type CronJobScope as e, DEFAULT_SCOPE_HELP as f, DEFAULT_SESSION_RETENTION_DAYS as g, type ExplorerAdapterDef as h, type FieldGroup as i, type FieldOption as j, INTEGRATION_DEBUG_EVENT as k, INTEGRATION_ENVIRONMENT_LABELS as l, INTEGRATION_STATUS_EVENT as m, type IntegrationDef as n, type IntegrationDefinition as o, type IntegrationEnvironment as p, type IntegrationId as q, type IntegrationPermissions as r, type IntegrationStatusKind as s, MIN_INTERVAL_SECONDS as t, type PublicFieldKind as u, type PublicFieldValue as v, SCHEDULE_TYPE_LABELS as w, SESSION_RETENTION_DAYS_MAX as x, SESSION_RETENTION_DAYS_MIN as y, SWAGGER_URL_DESCRIPTION as z };
