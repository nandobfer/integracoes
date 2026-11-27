import * as React from 'react';
import { ReactNode } from 'react';

interface CadastroHeaderProps {
    title: string;
    description: string;
    actionLabel?: string;
    onAction?: () => void;
    actionIcon?: ReactNode;
    children?: ReactNode;
}
declare const CadastroHeader: ({ title, description, actionLabel, onAction, actionIcon, children }: CadastroHeaderProps) => React.JSX.Element;

export { CadastroHeader };
