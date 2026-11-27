import Pusher from 'pusher';
import { I as IntegrationServerAdapter } from '../../../adapter-C1RKi1R9.js';
import { IntegrationTester } from '../../server/tester.js';
import { PusherValues, PusherClientConfig } from './index.js';
import '../../core/crons.js';
import '../../core/schedule.js';
import '../../core/definition.js';
import '../../core/fields.js';
import '../../core/registry.js';
import '../../server/secret-box.js';
import '../../server/store-types.js';
import '../../core/log-format.js';
import '../../core/pusher-url.js';

declare class PusherNotConfiguredError extends Error {
    constructor();
}
/**
 * Opções do cliente do servidor. Modo `host` (ex.: Soketi): host/porta/TLS vêm da URL; modo
 * `cluster`: Pusher na nuvem com TLS. `null` quando falta algo para o modo escolhido.
 */
declare function buildPusherServerOptions(values: PusherValues): Pusher.Options | null;
declare function isPusherServerConfigured(): Promise<boolean>;
/** Cliente sem instrumentação de debug — usado pelo próprio debug para evitar recursão. */
declare function getRawPusherServer(): Promise<Pusher>;
declare function getPusherServer(): Promise<Pusher>;
type TriggerResult = Awaited<ReturnType<Pusher["trigger"]>>;
/** Fachada instrumentada (debug da integração Pusher) com a API do `trigger`. */
declare const pusher: {
    trigger(channel: string | string[], event: string, data: any): Promise<TriggerResult>;
};
/**
 * Configuração pública do cliente (key, modo e cluster ou URL), com fallback para os valores do
 * servidor quando os campos "do cliente" estão vazios. Só envia o que vale para o modo ativo.
 * Nunca lança.
 */
declare function getPusherPublicConfig(): Promise<PusherClientConfig>;
/** Realtime da central (`IntegrationsServerDeps.realtime`) sobre o cliente sem instrumentação. */
declare const pusherRealtime: {
    trigger(channel: string, event: string, data: unknown): Promise<void>;
    isConfigured: typeof isPusherServerConfigured;
};
declare const testPusher: IntegrationTester;
declare function pusherServer(extension?: Omit<IntegrationServerAdapter, "id" | "kind">): IntegrationServerAdapter;

export { PusherNotConfiguredError, buildPusherServerOptions, getPusherPublicConfig, getPusherServer, getRawPusherServer, isPusherServerConfigured, pusher, pusherRealtime, pusherServer, testPusher };
