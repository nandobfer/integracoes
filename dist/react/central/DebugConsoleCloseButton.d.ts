import { type ComponentPropsWithoutRef } from "react";
import { Button } from "../ui/button";
type DebugConsoleCloseButtonProps = Omit<ComponentPropsWithoutRef<typeof Button>, "children">;
/**
 * "Fechar" (X) da barra do console de logs, compartilhado pela janela de logs e pela coluna de
 * debug do formulário. Repassa ref e props ao botão, então funciona dentro de `DialogClose asChild`.
 */
export declare const DebugConsoleCloseButton: import("react").ForwardRefExoticComponent<DebugConsoleCloseButtonProps & import("react").RefAttributes<HTMLButtonElement>>;
export {};
