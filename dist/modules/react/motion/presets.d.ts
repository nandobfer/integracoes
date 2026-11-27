import { Transition, Variants } from 'framer-motion';

/** Durações e presets de animação do app (≈150–300 ms, sem bloquear a interação). */
declare const DURATION: {
    readonly fast: 0.15;
    readonly base: 0.2;
    readonly slow: 0.3;
};
declare const easeOut: Transition;
declare const fadeUp: Variants;
declare const listContainer: Variants;
declare const listItem: Variants;
/** Troca de abas/etapas (`AnimatePresence mode="wait"`). */
declare const tabSwap: Variants;
/** Reversão animada de resposta otimista que falhou. */
declare const shakeOnError: {
    x: number[];
    transition: {
        duration: 0.3;
    };
};

export { DURATION, easeOut, fadeUp, listContainer, listItem, shakeOnError, tabSwap };
