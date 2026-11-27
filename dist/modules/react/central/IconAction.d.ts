import * as React from 'react';
import { ComponentProps, ReactNode } from 'react';
import { Button } from '../ui/button.js';
import 'class-variance-authority/types';
import 'class-variance-authority';

interface IconActionProps extends Omit<ComponentProps<typeof Button>, "children" | "size"> {
    /** Texto do tooltip e do `aria-label`. */
    label: string;
    icon: ReactNode;
}
/** Botão somente-ícone com tooltip e rótulo acessível. */
declare function IconAction({ label, icon, className, variant, ...props }: IconActionProps): React.JSX.Element;

export { IconAction };
