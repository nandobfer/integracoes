import * as React from 'react';
import { LucideIcon } from 'lucide-react';

interface IconActionProps {
    icon: LucideIcon;
    label: string;
    /** Explicação mostrada quando a ação está bloqueada. */
    disabledReason?: string | null;
    onClick: () => void;
    tone?: "default" | "danger";
    /** Ação em andamento: mostra o spinner e bloqueia novo clique. */
    busy?: boolean;
    className?: string;
}
/**
 * Botão de ícone com dica. Bloqueado, continua focável (`aria-disabled`) para a dica explicar o
 * motivo — botão `disabled` não recebe foco nem hover.
 */
declare function IconAction({ icon: Icon, label, disabledReason, onClick, tone, busy, className }: IconActionProps): React.JSX.Element;

export { IconAction };
