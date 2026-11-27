import { type IntegrationDefinition } from "../../core/definition";
/** Integração Pusher (ou servidor próprio compatível, ex.: Soketi): eventos em tempo real das telas. */
export declare const PUSHER_INTEGRATION_ID = "pusher";
/** `cluster`: Pusher na nuvem. `host`: servidor próprio compatível (ex.: Soketi) por URL. */
export type PusherMode = "cluster" | "host";
export declare const PUSHER_MODE_OPTIONS: readonly [{
    readonly value: "cluster";
    readonly label: "Cluster Pusher";
}, {
    readonly value: "host";
    readonly label: "Host próprio";
}];
export interface PusherValues {
    /** `cluster` (Pusher na nuvem) ou `host` (servidor próprio, ex.: Soketi). */
    mode: string;
    appId?: string;
    key?: string;
    cluster: string;
    url?: string;
    clientKey?: string;
    clientCluster?: string;
    clientUrl?: string;
    secret?: string;
    [key: string]: unknown;
}
/** Configuração pública do navegador (key, modo e cluster ou URL). */
export interface PusherClientConfig {
    key?: string;
    /** `host`: servidor próprio (ex.: Soketi) pela `url`; ausente ou `cluster`: Pusher na nuvem. */
    mode?: string;
    cluster?: string;
    url?: string;
}
export declare function pusherIntegration(overrides?: Partial<Omit<IntegrationDefinition, "id">>): IntegrationDefinition;
export * from "../../core/pusher-url";
