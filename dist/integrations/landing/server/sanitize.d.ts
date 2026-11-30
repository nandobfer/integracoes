import { type LandingDocument } from "../document/definition";
/** Itens proibidos encontrados no código (para a mensagem de recusa). */
export declare function forbiddenSlotContent(html: string): string[];
export interface SlotSanitizeResult {
    html: string;
    /** Itens proibidos que foram retirados. */
    proibidos: string[];
    /** Classes recusadas (tentam escapar do CSS). */
    classesRecusadas: string[];
    /** O sanitizador mudou o código (tags ou atributos fora da lista). */
    alterado: boolean;
}
export declare function sanitizeSlotHtml(html: string): SlotSanitizeResult;
/** Mensagem de recusa (vazia = código aceito como está). */
export declare function slotRefusalMessage(result: SlotSanitizeResult): string | null;
/** Documento com todos os slots sanitizados (leitura pública e publicação). */
export declare function sanitizeDocumentSlots(doc: LandingDocument): LandingDocument;
