import * as React from 'react';
import { ReactNode } from 'react';
import { LucideIcon } from 'lucide-react';

/**
 * "Executar agora" (extraído das Rotinas, OPE-117): botão secundário com spinner enquanto roda e, quando
 * bloqueado, o motivo num tooltip (o botão desabilitado não recebe ponteiro: o tooltip fica no wrapper).
 * Fundo do card (`bg-transparent`), nunca o fundo escuro do `outline`, para não competir com Salvar.
 */
declare function RunNowButton({ label, blockReason, pending, onClick, text, icon: Icon, className, }: {
    label: string;
    blockReason: string | null;
    pending: boolean;
    onClick: () => void;
    text?: string;
    icon?: LucideIcon;
    className?: string;
}): React.JSX.Element;
/** Confirmação explícita do "Executar agora", com o escopo da execução no texto. */
declare function RunNowDialog({ open, onOpenChange, title, description, confirmLabel, onConfirm, extraAction, children, }: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: ReactNode;
    description: ReactNode;
    confirmLabel?: string;
    onConfirm: () => void;
    /** Ação extra no rodapé (ex.: "Salvar e executar" com rascunho pendente). */
    extraAction?: {
        label: string;
        onClick: () => void;
    };
    children?: ReactNode;
}): React.JSX.Element;

export { RunNowButton, RunNowDialog };
