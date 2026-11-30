/**
 * Anexos de um pedido à IA: imagens (PNG, JPEG, WebP, GIF até 10 MB), PDF (até 20 MB), TXT, Markdown e CSV (até 1 MB)
 * e DOCX/ODT (viram PDF). No máximo 5. O servidor recusa tipo e tamanho fora disso antes de gravar.
 */
export interface LandingAttachment {
    id: string;
    nome: string;
}
export declare const LANDING_ATTACHMENT_ACCEPT = "image/png,image/jpeg,image/webp,image/gif,application/pdf,text/plain,text/markdown,text/csv,.md,.csv,.txt,.docx,.odt";
export declare function Attachments({ value, onChange, disabled }: {
    value: LandingAttachment[];
    onChange(next: LandingAttachment[]): void;
    disabled?: boolean;
}): import("react").JSX.Element;
