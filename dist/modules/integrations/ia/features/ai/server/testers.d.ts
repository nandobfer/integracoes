import { TestEmit, IntegrationTester } from '../../../../../server/tester.js';
import { AiApiKeyProviderId } from '../api-keys.js';
import '../../../../../core/log-format.js';
import 'zod';
import '../../../ai/providers.js';
import '../../../../../core/definition.js';
import '../../../../../core/crons.js';
import '../../../../../core/schedule.js';
import '../../../../../core/fields.js';
import '../../ai-billing/schemas.js';

/**
 * Com mais de uma chave em uso (OPE-179), confere cada uma: a chave quebrada aparece no status do
 * provedor, mesmo com o rodízio cobrindo a falha. Devolve o aviso (ou `null` se todas foram aceitas).
 */
declare function checkEachKey(provider: AiApiKeyProviderId, emit: TestEmit, signal: AbortSignal): Promise<string | null>;
declare const testOpencode: IntegrationTester;
declare const testGemini: IntegrationTester;
declare const testAnthropic: IntegrationTester;
declare const testOpenai: IntegrationTester;
declare const testDeepseek: IntegrationTester;
/** OpenCode Go: a lista de modelos é pública, então o teste também confere a chave (sem gerar nada). */
declare const testOpencodeGo: IntegrationTester;
/** Command Code: o catálogo é público, então o teste também confere a chave (sem gerar nada). */
declare const testCommandCode: IntegrationTester;
declare const testJev: IntegrationTester;
/** Hub: testa cada provedor configurado (gravando o status de cada um) e resume. */
declare const testAiHub: IntegrationTester;

export { checkEachKey, testAiHub, testAnthropic, testCommandCode, testDeepseek, testGemini, testJev, testOpenai, testOpencode, testOpencodeGo };
