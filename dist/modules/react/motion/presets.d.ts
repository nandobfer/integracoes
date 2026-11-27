import type { Transition, Variants } from "framer-motion";
/** Durações e presets de animação do app (≈150–300 ms, sem bloquear a interação). */
export declare const DURATION: {
    readonly fast: 0.15;
    readonly base: 0.2;
    readonly slow: 0.3;
};
export declare const easeOut: Transition;
export declare const fadeUp: Variants;
export declare const listContainer: Variants;
export declare const listItem: Variants;
/** Troca de abas/etapas (`AnimatePresence mode="wait"`). */
export declare const tabSwap: Variants;
/** Reversão animada de resposta otimista que falhou. */
export declare const shakeOnError: {
    x: number[];
    transition: {
        duration: 0.3;
    };
};
