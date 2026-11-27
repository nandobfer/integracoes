import * as React from 'react';
import { ReactNode } from 'react';
import { a as IntegrationId } from '../../../definition-ELfpJZ_a.js';
export { RealtimeIndicator } from './RealtimeIndicator.js';
import '../../../crons-C8xbExL1.js';
import '../../../schedule-nqa7kdJS.js';
import '../../../fields-PhumHk9B.js';
import '../hooks/useDebugLogStream.js';
import '../../../log-format-0j9xpxM5.js';

interface IntegrationDebugConsoleProps {
    integrationId: IntegrationId;
    /** Título à esquerda da barra (uma linha); os controles ficam à direita, alinhados a ele. */
    title: ReactNode;
    /** Texto auxiliar em linha própria, abaixo da barra. */
    description?: ReactNode;
    /** Ações extras após o Atualizar (ex.: Fechar do modal). */
    actions?: ReactNode;
    className?: string;
    consoleClassName?: string;
    /** Estado de maximização (controlado pelo pai, que sabe qual elemento maximizar). */
    maximized?: boolean;
    /** Sem ele, o botão Maximizar não aparece. */
    onMaximizedChange?: (maximized: boolean) => void;
    /** Mostra só as linhas deste escopo (`data.scope`, ex.: uma central de desenvolvimento). */
    scope?: string;
    /** Teste próprio no lugar do teste de conexão da integração (as linhas chegam pelo log). */
    onTest?: () => Promise<unknown>;
}
/** Espera a gravação em lote dos últimos eventos de debug antes de buscar sem Pusher. */
declare const TEST_REFRESH_DELAY_MS = 800;
/**
 * Terminal com os logs de debug da integração (`DebugLogConsole` + a fonte da integração). Barra
 * superior: título à esquerda; à direita, o indicador de tempo real, Testar conexão e Atualizar
 * (busca os eventos gravados desde o último recebido — funciona com ou sem Pusher).
 *
 * O teste roda no próprio terminal, sem modal: com o debug ligado, cada etapa do teste já é
 * gravada como evento de debug (`[teste] ...`), então as linhas chegam pelo mesmo fluxo dos
 * demais eventos. Os eventos do stream são ignorados aqui para não duplicar; ao terminar,
 * busca o que faltar (sem Pusher é a única via).
 */
declare function IntegrationDebugConsole({ integrationId, title, description, actions, className, consoleClassName, maximized, onMaximizedChange, scope, onTest }: IntegrationDebugConsoleProps): React.JSX.Element;

export { IntegrationDebugConsole, TEST_REFRESH_DELAY_MS };
