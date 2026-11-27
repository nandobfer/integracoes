import * as React from 'react';
import { ReactNode } from 'react';

/** Campo rotulado de formulário, com a mensagem de erro pt-BR. */
declare function Field({ id, label, error, children, className }: {
    id: string;
    label: string;
    error?: string;
    children: ReactNode;
    className?: string;
}): React.JSX.Element;

export { Field };
