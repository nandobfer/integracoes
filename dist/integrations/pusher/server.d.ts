import { type IntegrationServerAdapter } from "../../server/adapter";
import { type IntegrationTester } from "../../server/tester";
import { isPusherServerConfigured } from "./connection";
/** Servidor da integração Pusher: o cliente (`./connection`), o realtime da central, o teste de conexão e o adaptador. */
export { PusherNotConfiguredError, buildPusherServerOptions, getPusherPublicConfig, getPusherServer, getRawPusherServer, isPusherServerConfigured, pusher } from "./connection";
export declare const pusherRealtime: {
    trigger(channel: string, event: string, data: unknown): Promise<void>;
    isConfigured: typeof isPusherServerConfigured;
};
export declare const testPusher: IntegrationTester;
export declare function pusherServer(extension?: Omit<IntegrationServerAdapter, "id" | "kind">): IntegrationServerAdapter;
