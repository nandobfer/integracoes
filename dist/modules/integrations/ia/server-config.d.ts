import { AiApiKeyProviderId } from './features/ai/api-keys.js';
import 'zod';
import './ai/providers.js';
import '../../core/definition.js';
import '../../core/crons.js';
import '../../core/schedule.js';
import '../../core/fields.js';
import './features/ai-billing/schemas.js';

/**
 * Ganchos de servidor do subpath `/ia`, registrados pelo app ao montar o runtime (ex.: o Opex
 * sincroniza a chave principal com o Engramind quando ela muda).
 */
interface IaServerHooks {
    /** A chave principal de um provedor mudou (depois de gravada e auditada, fora da resposta). */
    onPrimaryKeyChanged?(provider: AiApiKeyProviderId, integrationId: string): Promise<void>;
}
declare function configureIaServer(next: IaServerHooks): void;
declare function iaServerHooks(): IaServerHooks;

export { type IaServerHooks, configureIaServer, iaServerHooks };
