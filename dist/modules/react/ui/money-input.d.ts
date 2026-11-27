import * as React from 'react';

interface MoneyInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> {
    value: number | null | undefined;
    onChange: (value: number) => void;
    /** Prefixo à esquerda (padrão: R$). */
    prefix?: string;
    decimals?: number;
}
/**
 * Campo monetário com digitação "bancária" — cópia do campo de valor do formulário de proposta do
 * Smart Desk (`MarketProposalDialog`): prefixo "R$", `formatNumberBR` na exibição e
 * `parseBankingInputBR` na digitação (os dígitos entram pelos centavos).
 */
declare const MoneyInput: React.ForwardRefExoticComponent<MoneyInputProps & React.RefAttributes<HTMLInputElement>>;

export { MoneyInput };
