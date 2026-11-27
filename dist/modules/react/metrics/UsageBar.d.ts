import * as React from 'react';
import { ReactNode } from 'react';

interface UsageBarProps {
    /** Rótulo à esquerda (ex.: "5h", "RAM"). */
    label: ReactNode;
    /** Percentual usado (0–100); `null` = indeterminado (sem % e segmento correndo pela trilha). */
    percent: number | null;
    /** Nome acessível da barra de progresso. */
    ariaLabel: string;
    /** Texto do valor para leitores de tela (`aria-valuetext`). */
    ariaValueText?: string;
    /** Texto pequeno antes do % (ex.: tempo até o reset, "usado / total"). */
    detail?: ReactNode;
    detailTitle?: string;
    /** Atributos de teste/estado no contêiner (ex.: `data-quota-window`). */
    dataAttributes?: Record<`data-${string}`, string>;
    /** Casas decimais do % exibido (padrão 0, inteiro). */
    fractionDigits?: number;
    /** `level` (padrão): cores pela faixa de consumo; `primary`: cor primária fixa, sem pulso. */
    tone?: "level" | "primary";
}
/**
 * Barra de consumo compartilhada (quota do OpenCode e recursos do servidor): rótulo, detalhe e %
 * animado à direita, barra colorida pela faixa (`usageLevel`), largura animada com Framer Motion e
 * pulso no vermelho a partir de 95% — sem animação com movimento reduzido. Também serve a progresso
 * (`tone="primary"`), inclusive indeterminado (`percent={null}`).
 */
declare function UsageBar({ label, percent, ariaLabel, ariaValueText, detail, detailTitle, dataAttributes, fractionDigits, tone }: UsageBarProps): React.JSX.Element;

export { UsageBar };
