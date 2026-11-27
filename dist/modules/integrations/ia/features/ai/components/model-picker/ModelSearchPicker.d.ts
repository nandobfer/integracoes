import * as React from 'react';
import { ReactElement, ReactNode } from 'react';
import { b as AiModelDto } from '../../../../../../../providers-CEVJvx5c.js';
import '../../../../../../../definition-ELfpJZ_a.js';
import '../../../../../../../crons-C8xbExL1.js';
import '../../../../../../../schedule-nqa7kdJS.js';
import '../../../../../../../fields-PhumHk9B.js';

interface ModelSearchPickerProps {
    trigger: ReactElement;
    models: {
        data?: AiModelDto[];
        isLoading: boolean;
    };
    onPick: (model: AiModelDto) => void;
    footer?: ReactNode;
    disabled?: boolean;
    /** Lista na largura do gatilho (campos de formulário); gatilhos compactos usam a largura própria. */
    matchTriggerWidth?: boolean;
    align?: "start" | "center" | "end";
}
/** Busca de modelos do OpenCode (configurações dos papéis e troca de modelo na mesa e no fork), com os favoritos no topo. */
declare function ModelSearchPicker({ trigger, models, onPick, footer, disabled, matchTriggerWidth, align }: ModelSearchPickerProps): React.JSX.Element;

export { ModelSearchPicker };
