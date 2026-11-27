import type { ComponentProps, ReactNode } from "react";
import { Button } from "../ui/button";
interface IconActionProps extends Omit<ComponentProps<typeof Button>, "children" | "size"> {
    /** Texto do tooltip e do `aria-label`. */
    label: string;
    icon: ReactNode;
}
/** Botão somente-ícone com tooltip e rótulo acessível. */
export declare function IconAction({ label, icon, className, variant, ...props }: IconActionProps): import("react").JSX.Element;
export {};
