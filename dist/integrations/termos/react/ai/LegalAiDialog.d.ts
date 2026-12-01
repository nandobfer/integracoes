import { type LegalVersionDto } from "../../index";
export interface LegalAiDialogProps {
    open: boolean;
    onOpenChange(open: boolean): void;
    vigente: LegalVersionDto | null;
    /** Somente leitura: a conversa abre, mas publicar fica desabilitado com o motivo. */
    readOnlyReason?: string | null;
}
export declare function LegalAiDialog({ open, onOpenChange, vigente, readOnlyReason }: LegalAiDialogProps): import("react").JSX.Element;
