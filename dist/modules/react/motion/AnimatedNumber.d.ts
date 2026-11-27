interface AnimatedNumberProps {
    value: number;
    formatter?: (value: number) => string;
    className?: string;
    duration?: number;
}
/** Número que anima entre valores (copiado do Smart Desk); respeita movimento reduzido. */
export declare function AnimatedNumber({ value, formatter, className, duration }: AnimatedNumberProps): import("react").JSX.Element;
export {};
