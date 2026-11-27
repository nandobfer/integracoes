import * as React from 'react';
import { ReactNode } from 'react';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
    icon?: LucideIcon;
    title: string;
    description?: string;
    actionLabel?: string;
    onAction?: () => void;
    children?: ReactNode;
}
/** Estado vazio padrão: ícone + texto pt-BR + ação opcional. */
declare function EmptyState({ icon: Icon, title, description, actionLabel, onAction, children }: EmptyStateProps): React.JSX.Element;

export { EmptyState };
