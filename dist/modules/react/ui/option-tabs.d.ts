import * as React from 'react';
import { ReactNode } from 'react';

/**
 * Seletor segmentado para "escolher uma opção de uma lista pequena" (2–4 opções), copiado do
 * seletor CIF/FOB do formulário de item de negociação do Smart Desk (`renderTabSelector`).
 * A cor ativa vem do tema (`primary`), nunca de valores fixos.
 * Acessível como `radiogroup`: setas navegam e selecionam, Home/End vão às pontas.
 */
interface OptionTabsOption<T extends string> {
    value: T;
    label: string;
    /** Texto completo (dica e leitor de tela) quando `label` é abreviado. */
    title?: string;
    /** Dica rica (tooltip) explicando quando escolher a opção; mostra um ícone de informação no botão. */
    tooltip?: ReactNode;
    disabled?: boolean;
}
interface OptionTabsProps<T extends string> {
    options: readonly OptionTabsOption<T>[];
    value: T;
    onChange: (value: T) => void;
    /** Rótulo acessível do grupo (quando não há `<Label>` associado por `aria-labelledby`). */
    "aria-label"?: string;
    "aria-labelledby"?: string;
    id?: string;
    disabled?: boolean;
    size?: "xs" | "sm" | "md";
    className?: string;
}
declare function OptionTabs<T extends string>({ options, value, onChange, id, disabled, size, className, ...aria }: OptionTabsProps<T>): React.JSX.Element;

export { OptionTabs, type OptionTabsOption };
