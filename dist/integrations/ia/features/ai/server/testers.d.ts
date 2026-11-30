import { type IntegrationTester, type TestEmit } from "../../../../../server/tester";
import type { AiApiKeyProviderId } from "../api-keys";
/**
 * Com mais de uma chave em uso (OPE-179), confere cada uma: a chave quebrada aparece no status do
 * provedor, mesmo com o rodízio cobrindo a falha. Devolve o aviso (ou `null` se todas foram aceitas).
 */
export declare function checkEachKey(provider: AiApiKeyProviderId, emit: TestEmit, signal: AbortSignal): Promise<string | null>;
export declare const testOpencode: IntegrationTester;
export declare const testGemini: IntegrationTester;
export declare const testAnthropic: IntegrationTester;
export declare const testOpenai: IntegrationTester;
export declare const testDeepseek: IntegrationTester;
/** OpenCode Go: a lista de modelos é pública, então o teste também confere a chave (sem gerar nada). */
export declare const testOpencodeGo: IntegrationTester;
/** Command Code: o catálogo é público, então o teste também confere a chave (sem gerar nada). */
export declare const testCommandCode: IntegrationTester;
/** Vercel AI Gateway: o catálogo é público, então o teste confere a chave pelos créditos da conta (sem gastar). */
export declare const testVercelGateway: IntegrationTester;
export declare const testJev: IntegrationTester;
/** Hub: testa cada provedor configurado (gravando o status de cada um) e resume. */
export declare const testAiHub: IntegrationTester;
