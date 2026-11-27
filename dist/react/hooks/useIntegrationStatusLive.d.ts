import { type IntegrationId } from "../../index";
/**
 * Status em tempo real: assina o canal privado de cada integração visível e aplica os eventos
 * `status-updated` (início → bolinha azul girando; fim → novo status) no cache do TanStack
 * Query. Sem Pusher no cliente não faz nada — o polling de `useIntegrations` cobre.
 */
export declare function useIntegrationStatusLive(ids: readonly IntegrationId[]): void;
