import * as React from 'react';
import { SearchDirection, ConsoleSearchResults } from './IntegrationConsole.js';
import '@xterm/addon-search';

interface DebugSearchBarProps {
    /** Busca e rola até a ocorrência (delegado ao terminal). */
    onSearch: (term: string, direction: SearchDirection) => void;
    onClear: () => void;
    /** `null` enquanto nenhuma busca foi feita. */
    results: ConsoleSearchResults | null;
    highlightLimit: number;
}
/**
 * `true` quando o Esc veio do campo de busca com texto — esse Esc é da busca (limpar), e quem
 * escuta o Esc antes do React (ex.: Radix Dialog, em captura) deve ignorá-lo.
 */
declare function isSearchEscape(event: Pick<Event, "target">): boolean;
/** Texto do contador: "5/11", "0/0" ou "1000+" quando passa do limite de destaques. */
declare function formatSearchCounter(results: ConsoleSearchResults | null, highlightLimit: number): string;
/**
 * Busca nos logs do terminal. Não filtra linhas: Enter procura a próxima ocorrência
 * (Shift+Enter, a anterior), rola até ela e destaca todas. Setas navegam; Esc limpa.
 * Sem diferenciar maiúsculas de minúsculas.
 */
declare function DebugSearchBar({ onSearch, onClear, results, highlightLimit }: DebugSearchBarProps): React.JSX.Element;

export { DebugSearchBar, formatSearchCounter, isSearchEscape };
