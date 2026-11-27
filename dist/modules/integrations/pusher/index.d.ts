import { IntegrationDefinition } from '../../core/definition.js';
export { PusherClientEndpoint, PusherEndpoint, isValidPusherClientUrls, isValidPusherUrl, parsePusherClientUrls, parsePusherUrl, pickPusherClientEndpoint } from '../../core/pusher-url.js';
import '../../core/crons.js';
import '../../core/schedule.js';
import '../../core/fields.js';

/** Integração Pusher (ou servidor próprio compatível, ex.: Soketi): eventos em tempo real das telas. */
declare const PUSHER_INTEGRATION_ID = "pusher";
/** `cluster`: Pusher na nuvem. `host`: servidor próprio compatível (ex.: Soketi) por URL. */
type PusherMode = "cluster" | "host";
declare const PUSHER_MODE_OPTIONS: readonly [{
    readonly value: "cluster";
    readonly label: "Cluster Pusher";
}, {
    readonly value: "host";
    readonly label: "Host próprio";
}];
interface PusherValues {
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
interface PusherClientConfig {
    key?: string;
    /** `host`: servidor próprio (ex.: Soketi) pela `url`; ausente ou `cluster`: Pusher na nuvem. */
    mode?: string;
    cluster?: string;
    url?: string;
}
declare function pusherIntegration(overrides?: Partial<Omit<IntegrationDefinition, "id">>): IntegrationDefinition;

export { PUSHER_INTEGRATION_ID, PUSHER_MODE_OPTIONS, type PusherClientConfig, type PusherMode, type PusherValues, pusherIntegration };
