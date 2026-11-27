interface ErrorStateProps {
    title?: string;
    description?: string;
    onRetry?: () => void;
}
/** Estado de erro padrão, com "Tentar novamente". */
export declare function ErrorState({ title, description, onRetry, }: ErrorStateProps): import("react").JSX.Element;
export {};
