import { Schema } from 'mongoose';
export { A as ApiToken, C as CronJobState, I as IApiToken, a as ICronJobState, b as IIntegration, c as IIntegrationLog, d as IIntegrationStatus, e as INTEGRATION_LOG_TTL_SECONDS, f as Integration, g as IntegrationLog, h as IntegrationStatus, r as reuseModel } from '../core-models-DCePXFrQ.js';
import '../definition-CqogNkQ0.js';
import '../dto-Bvqb4Y2P.js';
import '../log-format-CTL4yBIj.js';
import '../secret-box-CmUIpnom.js';

/**
 * Campos de auditoria inline (mesmo formato do Opex, do Zaturno e do dndicas) (`createdBy`, `updatedBy`, `createdAt`, `updatedAt`).
 *
 * Adaptado do Smart Desk: o contexto é passado em `_auditContext: { userId }` no documento
 * ou no update. Diferença deliberada: sem contexto, grava `"system"` em vez de lançar —
 * operações de sistema (rotinas, migrações) também escrevem.
 * A trilha de EVENTOS continua em `AuditLog` (`recordAudit`).
 */
interface AuditFields {
    createdBy: string;
    createdAt: Date;
    updatedBy: string;
    updatedAt: Date;
}
declare const SYSTEM_USER = "system";
declare function auditFields(schema: Schema): void;
declare function createAuditContext(userId: string | null | undefined): {
    userId: string;
};

export { type AuditFields, SYSTEM_USER, auditFields, createAuditContext };
