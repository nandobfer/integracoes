import type { LandingBlock, LandingSection } from "../../document/definition";
/** Marcações da prévia que só existem no editor (o visitante nunca as vê). */
/** Seção escondida: uma faixa no lugar dela, com "Mostrar". */
export declare function HiddenSectionBar({ section }: {
    section: LandingSection;
}): import("react").JSX.Element;
/** Slot vazio ou com erro: área marcada (só no editor), com o estado escrito. */
export declare function SlotPlaceholder({ block, error }: {
    block: LandingBlock;
    error: string | null;
}): import("react").JSX.Element;
