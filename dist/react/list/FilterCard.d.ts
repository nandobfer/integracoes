import type { ReactNode } from "react";
interface FilterCardProps {
    total?: number;
    children: ReactNode;
    /** Atributos do app no cartão (ex.: destaque dos guias, `slots.targetProps`). */
    targetProps?: Record<string, string | undefined>;
}
/** Cartão "Filtros" das listas: título com o contador de registros à direita. */
export declare function FilterCard({ total, children, targetProps }: FilterCardProps): import("react").JSX.Element;
export {};
