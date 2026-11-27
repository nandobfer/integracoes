import mongoose, { InferSchemaType, Types, Document, Schema, Model } from 'mongoose';
import { p as IntegrationEnvironment, v as PublicFieldValue } from './definition-CqogNkQ0.js';
import { b as IntegrationHealthStatus } from './dto-Bvqb4Y2P.js';
import { I as IntegrationLogLevel } from './log-format-CTL4yBIj.js';
import { E as EncryptedSecret } from './secret-box-CmUIpnom.js';

/**
 * Modelos Mongoose da central. Coleções e formatos IGUAIS aos que o Opex, o Zaturno e o dndicas já
 * gravam — trocar de código não muda nenhum documento. `mongoose` é dependência de par: os modelos
 * ficam no mesmo singleton que o app conecta.
 */
/** Reaproveita o modelo já registrado (HMR do Next). O cast evita a instanciação genérica cara dos tipos do Mongoose. */
declare function reuseModel<T>(name: string, schema: Schema): Model<T>;
/**
 * Configuração persistida de uma integração. Um documento por `integrationId`.
 *
 * - `publicValues`: texto/número/booleano simples, visível e editável na tela.
 * - `secretValues`: segredos cifrados (AES-256-GCM). `null` = "limpo explicitamente" — distinto de
 *   chave ausente, que cai no ambiente.
 */
interface IIntegration extends Document {
    integrationId: string;
    environment: IntegrationEnvironment;
    debugMode: boolean;
    swaggerUrl?: string | null;
    publicValues: Record<string, PublicFieldValue>;
    secretValues: Record<string, EncryptedSecret | null>;
    /** Chaveiro de chaves de API nomeadas; segredo cifrado como `secretValues`. */
    apiKeys?: {
        id: string;
        name: string;
        secret: EncryptedSecret;
        createdAt: Date;
        updatedAt: Date;
        createdBy?: string;
        billing?: unknown;
    }[];
    /** Chave principal do chaveiro (`null` = nenhuma). */
    activeApiKeyId?: string | null;
    /** Chaves em uso no rodízio, com a principal; ausente = só a principal. */
    selectedApiKeyIds?: string[];
    createdBy: string;
    createdAt: Date;
    updatedBy: string;
    updatedAt: Date;
}
declare const Integration: mongoose.Model<IIntegration, {}, {}, {}, mongoose.Document<unknown, {}, IIntegration, {}, mongoose.DefaultSchemaOptions> & IIntegration & Required<{
    _id: Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IIntegration & Required<{
    _id: Types.ObjectId;
}> & {
    __v: number;
}>;
/**
 * Último resultado do teste de conexão de cada integração. Separado da configuração de propósito: o
 * health check roda a cada poucos minutos e não pode reescrever `updatedBy/updatedAt` nem gerar
 * ruído de auditoria.
 */
interface IIntegrationStatus extends Document {
    integrationId: string;
    status: IntegrationHealthStatus;
    latencyMs?: number;
    message?: string;
    checkedAt: Date;
    source: "manual" | "scheduler";
    /** Início do teste em andamento; removido ao terminar. */
    runningSince?: Date | null;
}
declare const IntegrationStatus: mongoose.Model<IIntegrationStatus, {}, {}, {}, mongoose.Document<unknown, {}, IIntegrationStatus, {}, mongoose.DefaultSchemaOptions> & IIntegrationStatus & Required<{
    _id: Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IIntegrationStatus & Required<{
    _id: Types.ObjectId;
}> & {
    __v: number;
}>;
declare const INTEGRATION_LOG_TTL_SECONDS: number;
interface IIntegrationLog extends Document {
    integrationId: string;
    level: IntegrationLogLevel;
    message: string;
    data?: unknown;
    ts: Date;
    instance?: string;
}
declare const IntegrationLog: mongoose.Model<IIntegrationLog, {}, {}, {}, mongoose.Document<unknown, {}, IIntegrationLog, {}, mongoose.DefaultSchemaOptions> & IIntegrationLog & Required<{
    _id: Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IIntegrationLog & Required<{
    _id: Types.ObjectId;
}> & {
    __v: number;
}>;
/**
 * Estado de execução de cada rotina do agendador. `lockedUntil` é o lease: só a instância que o
 * reivindica atomicamente executa a rotina. `scheduleSignature` detecta edição do agendamento.
 */
interface ICronJobState extends Document {
    jobId: string;
    scheduleSignature: string;
    nextRunAt: Date;
    lockedUntil?: Date | null;
    lockedBy?: string | null;
    lastRunAt?: Date | null;
    lastFinishedAt?: Date | null;
    lastStatus?: "ok" | "error" | null;
    lastError?: string | null;
    lastDurationMs?: number | null;
}
declare const CronJobState: mongoose.Model<ICronJobState, {}, {}, {}, mongoose.Document<unknown, {}, ICronJobState, {}, mongoose.DefaultSchemaOptions> & ICronJobState & Required<{
    _id: Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, ICronJobState & Required<{
    _id: Types.ObjectId;
}> & {
    __v: number;
}>;
/**
 * Token de sistema da API interna. Guarda só o HASH (SHA-256) — o valor aparece uma única vez, ao
 * gerar — e o prefixo visível. Revogado não volta. `escopos` ausente = token legado.
 */
declare const apiTokenSchema: mongoose.Schema<any, mongoose.Model<any, any, any, any, any, any, any>, {}, {}, {}, {}, {
    collection: string;
}, {
    nome: string;
    prefixo: string;
    hash: string;
    escopos?: string[] | null | undefined;
    expiraEm?: NativeDate | null | undefined;
    ultimoUsoEm?: NativeDate | null | undefined;
    revogadoEm?: NativeDate | null | undefined;
}, mongoose.Document<unknown, {}, {
    nome: string;
    prefixo: string;
    hash: string;
    escopos?: string[] | null | undefined;
    expiraEm?: NativeDate | null | undefined;
    ultimoUsoEm?: NativeDate | null | undefined;
    revogadoEm?: NativeDate | null | undefined;
}, {
    id: string;
}, Omit<mongoose.DefaultSchemaOptions, "collection"> & {
    collection: string;
}> & Omit<{
    nome: string;
    prefixo: string;
    hash: string;
    escopos?: string[] | null | undefined;
    expiraEm?: NativeDate | null | undefined;
    ultimoUsoEm?: NativeDate | null | undefined;
    revogadoEm?: NativeDate | null | undefined;
} & {
    _id: Types.ObjectId;
} & {
    __v: number;
}, "id"> & mongoose.HydratedDocumentOverrides<{
    id: string;
}>, unknown, {
    nome: string;
    prefixo: string;
    hash: string;
    escopos?: string[] | null | undefined;
    expiraEm?: NativeDate | null | undefined;
    ultimoUsoEm?: NativeDate | null | undefined;
    revogadoEm?: NativeDate | null | undefined;
} & {
    _id: Types.ObjectId;
} & {
    __v: number;
}>;
type IApiToken = InferSchemaType<typeof apiTokenSchema> & {
    _id: Types.ObjectId;
    createdAt?: Date;
};
declare const ApiToken: mongoose.Model<IApiToken, {}, {}, {}, mongoose.Document<unknown, {}, IApiToken, {}, mongoose.DefaultSchemaOptions> & {
    nome: string;
    prefixo: string;
    hash: string;
    escopos?: string[] | null | undefined;
    expiraEm?: NativeDate | null | undefined;
    ultimoUsoEm?: NativeDate | null | undefined;
    revogadoEm?: NativeDate | null | undefined;
} & {
    _id: Types.ObjectId;
    createdAt?: Date;
} & Required<{
    _id: Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, {
    nome: string;
    prefixo: string;
    hash: string;
    escopos?: string[] | null | undefined;
    expiraEm?: NativeDate | null | undefined;
    ultimoUsoEm?: NativeDate | null | undefined;
    revogadoEm?: NativeDate | null | undefined;
} & {
    _id: Types.ObjectId;
    createdAt?: Date;
} & Required<{
    _id: Types.ObjectId;
}> & {
    __v: number;
}>;

export { ApiToken as A, CronJobState as C, type IApiToken as I, type ICronJobState as a, type IIntegration as b, type IIntegrationLog as c, type IIntegrationStatus as d, INTEGRATION_LOG_TTL_SECONDS as e, Integration as f, IntegrationLog as g, IntegrationStatus as h, reuseModel as r };
