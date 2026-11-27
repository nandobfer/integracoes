import type { ConsoleSearchResults, SearchDirection } from "./IntegrationConsole";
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
export declare function isSearchEscape(event: Pick<Event, "target">): boolean;
/** Texto do contador: "5/11", "0/0" ou "1000+" quando passa do limite de destaques. */
export declare function formatSearchCounter(results: ConsoleSearchResults | null, highlightLimit: number): string;
/**
 * Busca nos logs do terminal. Não filtra linhas: Enter procura a próxima ocorrência
 * (Shift+Enter, a anterior), rola até ela e destaca todas. Setas navegam; Esc limpa.
 * Sem diferenciar maiúsculas de minúsculas.
 */
export declare function DebugSearchBar({ onSearch, onClear, results, highlightLimit }: DebugSearchBarProps): import("react").JSX.Element;
export {};
