import { type ButtonHTMLAttributes, type ReactNode } from "react";
interface FieldTriggerProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "value"> {
    placeholder: string;
    value?: ReactNode;
    invalid?: boolean;
}
/** Gatilho com cara de campo (largura total) para os seletores com busca (`SearchPicker`). */
export declare const FieldTrigger: import("react").ForwardRefExoticComponent<FieldTriggerProps & import("react").RefAttributes<HTMLButtonElement>>;
export {};
