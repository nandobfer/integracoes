import { Dispatch, SetStateAction, ComponentType, ReactNode } from 'react';
import { z } from 'zod';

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

/**
 * Campos de uma integração: públicos (visíveis e editáveis na tela) e privados (segredos cifrados).
 * Módulo PURO: a tela usa as mesmas definições para desenhar o formulário e o servidor para validar,
 * resolver padrões e decidir o que cifrar.
 */

type IntegrationEnvironment = "interno" | "externo";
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
/** Identificador de uma integração (livre: cada app registra os seus). */
type IntegrationId = string;
/** Sinônimo de `IntegrationDefinition`. */
type IntegrationDef = IntegrationDefinition;

/**
 * Formato das linhas de log das integrações. Módulo puro, compartilhado entre o
 * console do servidor e o terminal da tela, para que ambos mostrem exatamente a mesma linha.
 */
type IntegrationLogLevel = "info" | "step" | "request" | "response" | "success" | "warn" | "error";
interface IntegrationLogLine {
    integrationId: string;
    level: IntegrationLogLevel;
    message: string;
    data?: unknown;
    /** ISO 8601. */
    ts: string;
    instance?: string;
}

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

declare const secretActionSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    action: z.ZodLiteral<"set">;
    value: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    action: z.ZodLiteral<"clear">;
}, z.core.$strip>], "action">;
type SecretAction = z.infer<typeof secretActionSchema>;
interface IntegrationUpdateInput {
    environment?: "interno" | "externo";
    debugMode?: boolean;
    /** `""` limpa. */
    swaggerUrl?: string;
    publicValues?: Record<string, unknown>;
    secrets?: Record<string, SecretAction | undefined>;
}

type PublicDraft = Record<string, PublicFieldValue | "">;
interface Draft {
    environment: IntegrationEnvironment;
    debugMode: boolean;
    swaggerUrl: string;
    publicValues: PublicDraft;
    secrets: Record<string, SecretAction | undefined>;
}
declare function draftFrom(detail: IntegrationDetailDto): Draft;
/** Diferença entre o rascunho e o salvo, no formato do PATCH. Número vazio vira ausente. */
declare function buildIntegrationPatch(fields: readonly PublicFieldDef[], detail: IntegrationDetailDto, draft: Draft): IntegrationUpdateInput;
declare const cardMotion: {
    readonly initial: {
        readonly opacity: 0;
        readonly y: 12;
    };
    readonly animate: {
        readonly opacity: 1;
        readonly y: 0;
    };
    readonly transition: {
        readonly duration: 0.3;
        readonly ease: "easeOut";
    };
};

/**
 * Contrato de adaptador — parte de CLIENTE. Liga-se à definição pura pelo `id` (ou pelo `kind`) e só
 * declara o que a integração desenha além do padrão: o formulário próprio (com abas e cards) e as
 * páginas por subcaminho. Sem adaptador de cliente, a integração usa o editor padrão.
 */
interface IntegrationEditorFormProps {
    def: IntegrationDefinition;
    data: IntegrationDetailDto;
    draft: Draft;
    setDraft: Dispatch<SetStateAction<Draft>>;
    dirty: boolean;
    pending: boolean;
    onSave: () => Promise<boolean>;
    onUndo: () => void;
    onExplore?: () => void;
}
interface IntegrationPageProps {
    /** Parâmetros do subcaminho (`centrais/:id` → `params.id`). */
    params: Record<string, string>;
    /** Segmentos depois do caminho da integração. */
    rest: string[];
}
interface IntegrationClientPage {
    /** Relativo ao caminho da integração (ex.: `centrais/:id`). */
    readonly path: string;
    readonly component: ComponentType<IntegrationPageProps>;
}
interface IntegrationClientAdapter {
    readonly id?: string;
    readonly kind?: string;
    /** Substitui o formulário padrão (ex.: abas do GitHub, da Inteligência Artificial). */
    readonly editor?: ComponentType<IntegrationEditorFormProps>;
    /** Cards extras no editor padrão, abaixo dos campos (ex.: Tokens de sistema da API interna). */
    readonly cards?: ComponentType<IntegrationEditorFormProps>;
    /** Páginas próprias abaixo do caminho da integração. */
    readonly pages?: readonly IntegrationClientPage[];
}
declare function defineIntegrationClient(adapter: IntegrationClientAdapter): IntegrationClientAdapter;
/** Acrescenta ou troca editor, cards e páginas de um adaptador existente, sem copiá-lo. */
declare function extendIntegrationClient(adapter: IntegrationClientAdapter, extension: Omit<IntegrationClientAdapter, "id" | "kind">): IntegrationClientAdapter;
/** Peças pontuais que o app pode trocar (ex.: o `Textarea` com modo Vim do Opex) e avisos próprios. */
interface IntegrationsSlots {
    /** Aviso exibido no topo das rotinas (ex.: prévia sem agendador automático). */
    cronsNotice?: ReactNode;
}

export { draftFrom as A, extendIntegrationClient as B, type CronJobDeclaration as C, type Draft as D, type IntegrationClientAdapter as I, type PublicFieldDef as P, type Schedule as S, type IntegrationEditorFormProps as a, type IntegrationId as b, type IntegrationListItemDto as c, type IntegrationClientPage as d, type IntegrationDefinition as e, type CronJobCapabilities as f, type IntegrationsSlots as g, type IntegrationLogLine as h, type IntegrationTestEvent as i, type IntegrationHealthDto as j, type IntegrationDetailDto as k, type IntegrationUpdateInput as l, type CronJobConfig as m, type CronJobStateDto as n, type IntegrationEnvironment as o, type PublicFieldValue as p, type ScheduleType as q, type SecretFieldDef as r, type IntegrationSecretStateDto as s, type SecretAction as t, type PublicDraft as u, type IntegrationDef as v, type IntegrationPageProps as w, buildIntegrationPatch as x, cardMotion as y, defineIntegrationClient as z };
