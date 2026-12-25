import { z } from "zod";
import { type TelemetryCatalog } from "./catalog";
import { type TelemetryBatch } from "./protocol";
/**
 * Validação do lote contra o catálogo do app. Objetos estritos: qualquer campo fora do contrato (texto digitado, id,
 * URL) recusa o lote inteiro. Só operações do navegador, com um resultado declarado, são aceitas de fora.
 */
export declare function telemetryBatchSchema(catalog: TelemetryCatalog): z.ZodType<TelemetryBatch>;
