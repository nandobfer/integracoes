import type { AiProviderId } from "../../../ai/providers";
/** Modelos disponíveis no provedor (somente leitura, com busca). Lista longa: virtualizada. */
export declare function AiModelsCard({ provider, dirty }: {
    provider: AiProviderId;
    dirty: boolean;
}): import("react").JSX.Element;
