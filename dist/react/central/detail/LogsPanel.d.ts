import type { RefObject } from "react";
import type { IntegrationId } from "../../../index";
interface LogsPanelProps {
    id: IntegrationId;
    visible: boolean;
    debugHeight: number | null | undefined;
    logsCardRef: RefObject<HTMLDivElement | null>;
    maximized: boolean;
    onMaximizedChange: (maximized: boolean) => void;
    onClose: () => void;
    /** `id` do painel, alvo do `aria-controls` do botão do título. */
    panelId: string;
    /** Nome da integração dos logs quando não é a da própria página (aba hospedada). */
    name?: string;
}
/** Painel lateral de logs da integração (modo debug), sobre o `DebugLogsPanel` compartilhado. */
export declare function LogsPanel({ id, visible, debugHeight, logsCardRef, maximized, onMaximizedChange, onClose, panelId, name }: LogsPanelProps): import("react").JSX.Element;
export {};
