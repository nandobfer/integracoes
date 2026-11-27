import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
interface EmptyStateProps {
    icon?: LucideIcon;
    title: string;
    description?: string;
    actionLabel?: string;
    onAction?: () => void;
    children?: ReactNode;
}
/** Estado vazio padrão: ícone + texto pt-BR + ação opcional. */
export declare function EmptyState({ icon: Icon, title, description, actionLabel, onAction, children }: EmptyStateProps): import("react").JSX.Element;
export {};
