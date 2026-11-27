import { Model } from 'mongoose';

/**
 * Último catálogo de preços bom de cada fonte (OPE-203): `models.dev` e `command-code`. Só os preços usados;
 * é a cópia que vale quando a fonte não responde (inclusive depois de um reinício).
 */
interface IAiPriceCatalog {
    source: string;
    data: unknown;
    fetchedAt: Date;
}
declare const AiPriceCatalog: Model<IAiPriceCatalog>;

export { AiPriceCatalog, type IAiPriceCatalog };
