import { type ReactNode } from "react";
import { type IntegrationLogLine } from "../../core/log-format";
import type { DebugStreamMode } from "../hooks/useDebugLogStream";
import { type ConsoleSearchResults, type IntegrationConsoleHandle, type SearchDirection } from "./IntegrationConsole";
/**
 * Terminal de logs de debug compartilhado (integrações e plugins): a barra (título, tempo real,
 * ações extras, Atualizar, Maximizar e as ações do pai), a busca e o terminal. Os dados vêm do hook
 * da fonte (`useIntegrationDebugLogs`, `usePluginDebugLogs`), que escreve no terminal por
 * `useDebugTerminal().onLines`.
 */
export interface DebugTerminal {
    consoleRef: React.RefObject<IntegrationConsoleHandle | null>;
    onLines: (lines: IntegrationLogLine[], reset: boolean) => void;
    searchResults: ConsoleSearchResults | null;
    setSearchResults: (results: ConsoleSearchResults | null) => void;
    search: (term: string, direction: SearchDirection) => void;
    clearSearch: () => void;
}
/** Estado do terminal: escreve as linhas com o rótulo da fonte e controla a busca. */
export declare function useDebugTerminal(tag: string): DebugTerminal;
export interface DebugLogConsoleProps {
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
export declare function DebugLogConsole({ terminal, logs, title, description, extraActions, actions, className, consoleClassName, maximized, onMaximizedChange, placeholder }: DebugLogConsoleProps): import("react").JSX.Element;
