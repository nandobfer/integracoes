import * as React from 'react';

interface ErrorStateProps {
    title?: string;
    description?: string;
    onRetry?: () => void;
}
/** Estado de erro padrão, com "Tentar novamente". */
declare function ErrorState({ title, description, onRetry, }: ErrorStateProps): React.JSX.Element;

export { ErrorState };
