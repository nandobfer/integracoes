import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
interface PanelMessageProps {
    icon: LucideIcon;
    tone?: "muted" | "warning" | "destructive";
    title: string;
    description?: string;
    children?: ReactNode;
}
/** Aviso compacto dos painéis de consumo (vazio, falha, sem configuração), com ação opcional. */
export declare function PanelMessage({ icon: Icon, tone, title, description, children }: PanelMessageProps): import("react").JSX.Element;
export {};
