export declare const GOTENBERG_PDF_ROUTE = "/forms/chromium/convert/html";
export declare const GOTENBERG_SCREENSHOT_ROUTE = "/forms/chromium/screenshot/html";
/** Teto do `GET /health` (o tempo limite da conversão vale só quando é menor). */
export declare const GOTENBERG_HEALTH_TIMEOUT_MS = 10000;
/** Campos do formulário do Gotenberg (`paperWidth`, `scale`, `width`, `format`…), já como texto. */
export type GotenbergFormFields = Record<string, string>;
export interface GotenbergTarget {
    baseUrl: string;
    timeoutMs: number;
}
export declare function gotenbergTarget(): Promise<GotenbergTarget>;
/** HTML → PDF (`POST /forms/chromium/convert/html`). */
export declare function convertHtml(html: string, fields?: GotenbergFormFields, signal?: AbortSignal): Promise<Buffer>;
export declare const GOTENBERG_OFFICE_ROUTE = "/forms/libreoffice/convert";
/**
 * Documento do Office/LibreOffice (DOCX, ODT…) → PDF (`POST /forms/libreoffice/convert`). Exige a imagem do Gotenberg
 * COM o LibreOffice (a variante `-chromium` não tem a rota e responde 404).
 */
export declare function convertOfficeDocument(body: Buffer, filename: string, signal?: AbortSignal): Promise<Buffer>;
/** HTML → imagem (`POST /forms/chromium/screenshot/html`). */
export declare function screenshotHtml(html: string, fields?: GotenbergFormFields, signal?: AbortSignal): Promise<Buffer>;
export interface GotenbergHealth {
    status: string;
    chromium: string | null;
}
/** `GET /health` (teste da integração). O Gotenberg responde 503 com o corpo quando o Chromium cai. */
export declare function gotenbergHealth(signal?: AbortSignal): Promise<GotenbergHealth>;
