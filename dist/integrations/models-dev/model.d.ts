import { type Model } from "mongoose";
/**
 * Último catálogo de preços bom de cada fonte pública (ex.: `models.dev`). Só os preços usados;
 * é a cópia que vale quando a fonte não responde (inclusive depois de um reinício).
 */
export interface IAiPriceCatalog {
    source: string;
    data: unknown;
    fetchedAt: Date;
}
export declare const AiPriceCatalog: Model<IAiPriceCatalog>;
