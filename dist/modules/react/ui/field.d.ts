import type { ReactNode } from "react";
/** Campo rotulado de formulário, com a mensagem de erro pt-BR. */
export declare function Field({ id, label, error, children, className }: {
    id: string;
    label: string;
    error?: string;
    children: ReactNode;
    className?: string;
}): import("react").JSX.Element;
