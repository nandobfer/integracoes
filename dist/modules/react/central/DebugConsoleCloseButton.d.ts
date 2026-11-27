import * as React from 'react';
import { ComponentPropsWithoutRef } from 'react';
import { Button } from '../ui/button.js';
import 'class-variance-authority/types';
import 'class-variance-authority';

type DebugConsoleCloseButtonProps = Omit<ComponentPropsWithoutRef<typeof Button>, "children">;
/**
 * "Fechar" (X) da barra do console de logs, compartilhado pela janela de logs e pela coluna de
 * debug do formulário. Repassa ref e props ao botão, então funciona dentro de `DialogClose asChild`.
 */
declare const DebugConsoleCloseButton: React.ForwardRefExoticComponent<DebugConsoleCloseButtonProps & React.RefAttributes<HTMLButtonElement>>;

export { DebugConsoleCloseButton };
