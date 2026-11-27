import { a as IntegrationId } from '../../../definition-ELfpJZ_a.js';
import '../../../crons-C8xbExL1.js';
import '../../../schedule-nqa7kdJS.js';
import '../../../fields-PhumHk9B.js';

/**
 * Status em tempo real: assina o canal privado de cada integração visível e aplica os eventos
 * `status-updated` (início → bolinha azul girando; fim → novo status) no cache do TanStack
 * Query. Sem Pusher no cliente não faz nada — o polling de `useIntegrations` cobre.
 */
declare function useIntegrationStatusLive(ids: readonly IntegrationId[]): void;

export { useIntegrationStatusLive };
