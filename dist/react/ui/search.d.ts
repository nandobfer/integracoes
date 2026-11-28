export type SearchProps = Omit<React.ComponentProps<"input">, "size" | "value" | "defaultValue" | "onChange" | "type"> & {
    /** Nome da busca, como "Buscar pedidos". Fica escondido por padrão: a lupa e o texto de exemplo já explicam. */
    label?: string;
    isLabelHidden?: boolean;
    value?: string;
    defaultValue?: string;
    /** A cada tecla. */
    onValueChange?: (value: string) => void;
    /** Quando buscar: ao apertar Enter, ao limpar e, com debounceMs, depois de uma pausa na digitação. */
    onSearch?: (value: string) => void;
    /** Busca enquanto digita, depois desta pausa (ms). Sem ela, só no Enter. */
    debounceMs?: number;
    isLoading?: boolean;
    /** Resultado anunciado ao leitor de tela quando muda, como "12 pedidos encontrados". */
    resultsText?: string;
    clearLabel?: string;
    className?: string;
};
/** Campo de busca: lupa, botão de limpar, Enter busca e Esc limpa. */
export declare function Search({ label, isLabelHidden, value, defaultValue, onValueChange, onSearch, debounceMs, isLoading, resultsText, clearLabel, id, className, onKeyDown, ...props }: SearchProps): import("react").JSX.Element;
