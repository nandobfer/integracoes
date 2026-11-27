import Pusher from "pusher";
import { type IntegrationServerAdapter } from "../../server/adapter";
import { type IntegrationTester } from "../../server/tester";
import { type PusherClientConfig, type PusherValues } from "./index";
export declare class PusherNotConfiguredError extends Error {
    constructor();
}
/**
 * Opções do cliente do servidor. Modo `host` (ex.: Soketi): host/porta/TLS vêm da URL; modo
 * `cluster`: Pusher na nuvem com TLS. `null` quando falta algo para o modo escolhido.
 */
export declare function buildPusherServerOptions(values: PusherValues): Pusher.Options | null;
export declare function isPusherServerConfigured(): Promise<boolean>;
/** Cliente sem instrumentação de debug — usado pelo próprio debug para evitar recursão. */
export declare function getRawPusherServer(): Promise<Pusher>;
export declare function getPusherServer(): Promise<Pusher>;
type TriggerArgs = Parameters<Pusher["trigger"]>;
type TriggerResult = Awaited<ReturnType<Pusher["trigger"]>>;
/** Fachada instrumentada (debug da integração Pusher) com a API do `trigger`. */
export declare const pusher: {
    trigger(channel: string | string[], event: string, data: any): Promise<TriggerResult>;
};
/**
 * Configuração pública do cliente (key, modo e cluster ou URL), com fallback para os valores do
 * servidor quando os campos "do cliente" estão vazios. Só envia o que vale para o modo ativo.
 * Nunca lança.
 */
export declare function getPusherPublicConfig(): Promise<PusherClientConfig>;
/** Realtime da central (`IntegrationsServerDeps.realtime`) sobre o cliente sem instrumentação. */
export declare const pusherRealtime: {
    trigger(channel: string, event: string, data: unknown): Promise<void>;
    isConfigured: typeof isPusherServerConfigured;
};
export declare const testPusher: IntegrationTester;
export declare function pusherServer(extension?: Omit<IntegrationServerAdapter, "id" | "kind">): IntegrationServerAdapter;
export {};
