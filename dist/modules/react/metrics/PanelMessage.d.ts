import * as React from 'react';
import { ReactNode } from 'react';
import { LucideIcon } from 'lucide-react';

interface PanelMessageProps {
    icon: LucideIcon;
    tone?: "muted" | "warning" | "destructive";
    title: string;
    description?: string;
    children?: ReactNode;
}
/** Aviso compacto dos painéis de consumo (vazio, falha, sem configuração), com ação opcional. */
declare function PanelMessage({ icon: Icon, tone, title, description, children }: PanelMessageProps): React.JSX.Element;

export { PanelMessage };
