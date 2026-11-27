import { type ReactNode } from "react";
interface CadastroHeaderProps {
    title: string;
    description: string;
    actionLabel?: string;
    onAction?: () => void;
    actionIcon?: ReactNode;
    children?: ReactNode;
}
export declare const CadastroHeader: ({ title, description, actionLabel, onAction, actionIcon, children }: CadastroHeaderProps) => import("react").JSX.Element;
export {};
