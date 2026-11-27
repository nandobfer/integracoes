import { z } from 'zod';
import { o as IntegrationDefinition, A as Schedule } from './definition-CqogNkQ0.js';

declare const scheduleSchema: z.ZodType<Schedule>;
declare const cronJobSchema: z.ZodObject<{
    id: z.ZodString;
    label: z.ZodString;
    kind: z.ZodEnum<{
        http: "http";
        internal: "internal";
    }>;
    path: z.ZodOptional<z.ZodString>;
    schedule: z.ZodType<Schedule, unknown, z.core.$ZodTypeInternals<Schedule, unknown>>;
    enabled: z.ZodBoolean;
    scope: z.ZodOptional<z.ZodEnum<{
        pending: "pending";
        all: "all";
    }>>;
    retentionDays: z.ZodOptional<z.ZodNumber>;
}, z.core.$strip>;
declare const cronJobsSchema: z.ZodArray<z.ZodObject<{
    id: z.ZodString;
    label: z.ZodString;
    kind: z.ZodEnum<{
        http: "http";
        internal: "internal";
    }>;
    path: z.ZodOptional<z.ZodString>;
    schedule: z.ZodType<Schedule, unknown, z.core.$ZodTypeInternals<Schedule, unknown>>;
    enabled: z.ZodBoolean;
    scope: z.ZodOptional<z.ZodEnum<{
        pending: "pending";
        all: "all";
    }>>;
    retentionDays: z.ZodOptional<z.ZodNumber>;
}, z.core.$strip>>;
/**
 * "Documentação Swagger (OpenAPI)": opcional, http(s). Vazio limpa. O conteúdo (OpenAPI 3.x) só
 * é verificado ao explorar — salvar não depende da documentação estar no ar.
 */
declare const swaggerUrlSchema: z.ZodString;
declare const secretActionSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    action: z.ZodLiteral<"set">;
    value: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    action: z.ZodLiteral<"clear">;
}, z.core.$strip>], "action">;
type SecretAction = z.infer<typeof secretActionSchema>;
declare function buildIntegrationUpdateSchema(def: Pick<IntegrationDefinition, "publicFields" | "secretFields">): z.ZodObject<{
    environment: z.ZodOptional<z.ZodEnum<{
        interno: "interno";
        externo: "externo";
    }>>;
    debugMode: z.ZodOptional<z.ZodBoolean>;
    swaggerUrl: z.ZodOptional<z.ZodString>;
    publicValues: z.ZodOptional<z.ZodObject<{
        [x: string]: z.ZodTypeAny<unknown, unknown, z.core.$ZodTypeInternals<unknown, unknown>>;
    }, z.core.$strict>>;
    secrets: z.ZodOptional<z.ZodObject<{
        [x: string]: z.ZodTypeAny<unknown, unknown, z.core.$ZodTypeInternals<unknown, unknown>>;
    }, z.core.$strict>>;
}, z.core.$strict>;
interface IntegrationUpdateInput {
    environment?: "interno" | "externo";
    debugMode?: boolean;
    /** `""` limpa. */
    swaggerUrl?: string;
    publicValues?: Record<string, unknown>;
    secrets?: Record<string, SecretAction | undefined>;
}

/** Erro de regra de negócio com status HTTP (respondido como `{ success: false, error, code }`). Puro: vale no app inteiro. */
declare class DomainError extends Error {
    readonly status: number;
    readonly code?: string | undefined;
    readonly details?: unknown | undefined;
    constructor(status: number, message: string, code?: string | undefined, details?: unknown | undefined);
}

export { DomainError as D, type IntegrationUpdateInput as I, type SecretAction as S, cronJobsSchema as a, buildIntegrationUpdateSchema as b, cronJobSchema as c, secretActionSchema as d, swaggerUrlSchema as e, scheduleSchema as s };
