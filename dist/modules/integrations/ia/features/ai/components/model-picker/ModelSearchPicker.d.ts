import type { ReactElement, ReactNode } from "react";
import type { AiModelDto } from "../../../../ai/providers";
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
export declare function ModelSearchPicker({ trigger, models, onPick, footer, disabled, matchTriggerWidth, align }: ModelSearchPickerProps): import("react").JSX.Element;
export {};
