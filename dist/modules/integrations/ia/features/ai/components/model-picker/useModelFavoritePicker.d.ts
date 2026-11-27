import { ReactNode } from 'react';
import { b as AiModelDto } from '../../../../../../../providers-CEVJvx5c.js';
import '../../../../../../../definition-ELfpJZ_a.js';
import '../../../../../../../crons-C8xbExL1.js';
import '../../../../../../../schedule-nqa7kdJS.js';
import '../../../../../../../fields-PhumHk9B.js';

interface ModelFavoritePickerProps {
    pinFirst?: (item: AiModelDto) => boolean;
    renderItemAction?: (item: AiModelDto) => ReactNode;
}
/**
 * Props do `SearchPicker` de modelos ligadas aos favoritos: estrela em cada opção e favoritos do
 * provedor no topo. Sem provedor (ex.: campo esperando a escolha do provedor), devolve vazio.
 * Compartilhado por `ModelPickerField` e `ModelSearchPicker`.
 */
declare function useModelFavoritePicker(provider: string | null | undefined): ModelFavoritePickerProps;

export { type ModelFavoritePickerProps, useModelFavoritePicker };
