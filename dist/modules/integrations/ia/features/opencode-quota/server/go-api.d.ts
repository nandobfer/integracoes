import { GoModelCost } from '../go-logic.js';
import { GoStatus } from '../go-schemas.js';
import '../../subscription-usage/cycle-logic.js';
import '../../subscription-usage/types.js';
import '../go-constants.js';
import '../../subscription-usage/constants.js';
import '../go-types.js';
import 'zod';

declare class GoConsoleError extends Error {
    readonly status: number | null;
    constructor(message: string, status: number | null);
}
/** `GET /go/status`: ciclo e medidores (5h, semana, mês), sem os campos de pagamento. */
declare function fetchGoStatus(apiKey: string, signal?: AbortSignal): Promise<GoStatus>;
/** `GET /usage/models` de um dia UTC: custo real por modelo (a API pagina de 10 em 10 e ignora `pageSize`). */
declare function fetchGoModelsCost(apiKey: string, date: string, signal?: AbortSignal): Promise<GoModelCost[]>;
/** `GET /usage/cost-by-day`: custo real por dia UTC (micro-cents). */
declare function fetchGoCostByDay(apiKey: string, from: string, to: string, signal?: AbortSignal): Promise<Map<string, number>>;

export { GoConsoleError, fetchGoCostByDay, fetchGoModelsCost, fetchGoStatus };
