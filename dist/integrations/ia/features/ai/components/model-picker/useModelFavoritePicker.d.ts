import { type ReactNode } from "react";
import type { AiModelDto } from "../../../../ai/providers";
export interface ModelFavoritePickerProps {
    pinFirst?: (item: AiModelDto) => boolean;
    renderItemAction?: (item: AiModelDto) => ReactNode;
}
/**
 * Props do `SearchPicker` de modelos ligadas aos favoritos: estrela em cada opção e favoritos do
 * provedor no topo. Sem provedor (ex.: campo esperando a escolha do provedor), devolve vazio.
 * Compartilhado por `ModelPickerField` e `ModelSearchPicker`.
 */
export declare function useModelFavoritePicker(provider: string | null | undefined): ModelFavoritePickerProps;
