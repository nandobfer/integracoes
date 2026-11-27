import { ReactNode } from "react";
interface FilterGroupProps {
    label: string;
    children: ReactNode;
    className?: string;
}
export declare function FilterGroup({ label, children, className }: FilterGroupProps): import("react").JSX.Element;
export {};
