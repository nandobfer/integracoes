import * as React from 'react';

interface AnimatedNumberProps {
    value: number;
    formatter?: (value: number) => string;
    className?: string;
    duration?: number;
}
/** Número que anima entre valores (copiado do Smart Desk); respeita movimento reduzido. */
declare function AnimatedNumber({ value, formatter, className, duration }: AnimatedNumberProps): React.JSX.Element;

export { AnimatedNumber };
