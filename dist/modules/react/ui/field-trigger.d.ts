import * as React from 'react';
import { ButtonHTMLAttributes, ReactNode } from 'react';

interface FieldTriggerProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "value"> {
    placeholder: string;
    value?: ReactNode;
    invalid?: boolean;
}
/** Gatilho com cara de campo (largura total) para os seletores com busca (`SearchPicker`). */
declare const FieldTrigger: React.ForwardRefExoticComponent<FieldTriggerProps & React.RefAttributes<HTMLButtonElement>>;

export { FieldTrigger };
