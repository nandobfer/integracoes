import * as React from 'react';
import { ISearchOptions } from '@xterm/addon-search';

type SearchDirection = "next" | "previous";
/** Resultado da busca: `index` base 0 (-1 = acima do limite de destaques ou sem seleção). */
interface ConsoleSearchResults {
    index: number;
    count: number;
}
interface IntegrationConsoleHandle {
    /** Anexa linhas já formatadas (podem conter cores ANSI). */
    writeLines(lines: string[]): void;
    /** Anexa texto cru (sem quebra de linha no fim): trechos de um log que chega aos poucos. */
    write(text: string): void;
    clear(): void;
    /** Busca `term` (sem diferenciar maiúsculas) e rola até a ocorrência. `false` = nada encontrado. */
    search(term: string, direction: SearchDirection): boolean;
    /** Remove destaques e encerra a busca ativa. */
    clearSearch(): void;
}
interface IntegrationConsoleProps {
    className?: string;
    /** Linha mostrada enquanto nada foi escrito. */
    placeholder?: string;
    /** Contagem/posição da busca, sempre que mudar. */
    onSearchResults?: (results: ConsoleSearchResults) => void;
    /** Linhas mantidas no buffer (padrão 5000). */
    scrollback?: number;
    /** Rótulo acessível (padrão "Console da integração"). */
    ariaLabel?: string;
}
/** Máximo de ocorrências destacadas (padrão do addon). Acima disso o índice vem como -1. */
declare const SEARCH_HIGHLIGHT_LIMIT = 1000;
/** Destaques da busca. O addon exige cores `#RRGGBB`. */
declare const SEARCH_OPTIONS: ISearchOptions;
/**
 * Terminal somente leitura (xterm.js) para logs de teste e de debug das integrações.
 *
 * Carregado apenas no navegador: o import do xterm acontece dentro do efeito. Linhas que
 * chegam antes de o terminal abrir ficam em fila e são escritas assim que ele monta.
 *
 * Busca (`@xterm/addon-search`): procura no buffer do terminal (até o `scrollback`), sem
 * filtrar linhas; destaca todas as ocorrências e a atual. Com busca ativa, linhas novas
 * recalculam destaques e contagem mantendo a ocorrência atual (`incremental`).
 */
declare const IntegrationConsole: React.ForwardRefExoticComponent<IntegrationConsoleProps & React.RefAttributes<IntegrationConsoleHandle>>;

export { type ConsoleSearchResults, IntegrationConsole, type IntegrationConsoleHandle, SEARCH_HIGHLIGHT_LIMIT, SEARCH_OPTIONS, type SearchDirection };
