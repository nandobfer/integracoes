import { type AiProviderId } from "../../../ai/providers";
/**
 * Modelos disponíveis no provedor (somente leitura, com busca): os de texto e os de decisão (OPE-268), estes com o selo
 * "Decisão" e os limites. Lista longa: virtualizada.
 */
export declare function AiModelsCard({ provider, dirty }: {
    provider: AiProviderId;
    dirty: boolean;
}): import("react").JSX.Element;
