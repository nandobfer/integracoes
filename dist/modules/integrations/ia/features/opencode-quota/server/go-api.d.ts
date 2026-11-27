import { type GoModelCost } from "../go-logic";
import { type GoStatus } from "../go-schemas";
export declare class GoConsoleError extends Error {
    readonly status: number | null;
    constructor(message: string, status: number | null);
}
/** `GET /go/status`: ciclo e medidores (5h, semana, mês), sem os campos de pagamento. */
export declare function fetchGoStatus(apiKey: string, signal?: AbortSignal): Promise<GoStatus>;
/** `GET /usage/models` de um dia UTC: custo real por modelo (a API pagina de 10 em 10 e ignora `pageSize`). */
export declare function fetchGoModelsCost(apiKey: string, date: string, signal?: AbortSignal): Promise<GoModelCost[]>;
/** `GET /usage/cost-by-day`: custo real por dia UTC (micro-cents). */
export declare function fetchGoCostByDay(apiKey: string, from: string, to: string, signal?: AbortSignal): Promise<Map<string, number>>;
