import * as React$1 from 'react';
import { ReactNode } from 'react';
import { a as IntegrationLogLine } from '../../../log-format-0j9xpxM5.js';
import { DebugStreamMode } from '../hooks/useDebugLogStream.js';
import { IntegrationConsoleHandle, ConsoleSearchResults, SearchDirection } from './IntegrationConsole.js';
import '@xterm/addon-search';

/**
 * Terminal de logs de debug compartilhado (integrações e plugins): a barra (título, tempo real,
 * ações extras, Atualizar, Maximizar e as ações do pai), a busca e o terminal. Os dados vêm do hook
 * da fonte (`useIntegrationDebugLogs`, `usePluginDebugLogs`), que escreve no terminal por
 * `useDebugTerminal().onLines`.
 */
interface DebugTerminal {
    consoleRef: React.RefObject<IntegrationConsoleHandle | null>;
    onLines: (lines: IntegrationLogLine[], reset: boolean) => void;
    searchResults: ConsoleSearchResults | null;
    setSearchResults: (results: ConsoleSearchResults | null) => void;
    search: (term: string, direction: SearchDirection) => void;
    clearSearch: () => void;
}
/** Estado do terminal: escreve as linhas com o rótulo da fonte e controla a busca. */
declare function useDebugTerminal(tag: string): DebugTerminal;
interface DebugLogConsoleProps {
    terminal: DebugTerminal;
    logs: {
        mode: DebugStreamMode;
        loading: boolean;
        error: string | null;
        refresh: () => void | Promise<void>;
    };
    title: ReactNode;
    description?: ReactNode;
    /** Botões antes do Atualizar (ex.: Testar conexão da integração). */
    extraActions?: ReactNode;
    /** Ações após o Atualizar (ex.: Fechar do modal). */
    actions?: ReactNode;
    className?: string;
    consoleClassName?: string;
    maximized?: boolean;
    /** Sem ele, o botão Maximizar não aparece. */
    onMaximizedChange?: (maximized: boolean) => void;
    placeholder?: string;
}
declare function DebugLogConsole({ terminal, logs, title, description, extraActions, actions, className, consoleClassName, maximized, onMaximizedChange, placeholder }: DebugLogConsoleProps): React$1.JSX.Element;

export { DebugLogConsole, type DebugLogConsoleProps, type DebugTerminal, useDebugTerminal };
