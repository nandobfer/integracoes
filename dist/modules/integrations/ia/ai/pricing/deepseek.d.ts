import { PriceRates, ModelPrice } from './types.js';

/**
 * Tabela oficial do DeepSeek (módulo PURO, OPE-203), conferida em https://api-docs.deepseek.com/quick_start/pricing
 * em 26/11/2026. Preços por 1M de tokens; o DeepSeek não cobra escrita de cache (entrada sem cache = "cache miss").
 *
 * Pico: segunda a sexta, 01:00–04:00 e 06:00–10:00 UTC, pelo horário de INÍCIO da chamada. Todo o resto é fora de pico,
 * inclusive fins de semana e feriados chineses inteiros (o dia do feriado é o do calendário de Pequim, UTC+8; a
 * lista é editável no campo "Feriados fora de pico" da integração DeepSeek).
 */
declare const DEEPSEEK_PRICING_URL = "https://api-docs.deepseek.com/quick_start/pricing";
/**
 * Feriados oficiais da China (dias de folga, sem os sábados/domingos de trabalho compensatório), semeados como valor
 * padrão do campo "Feriados fora de pico" da integração DeepSeek (editável). Fonte: avisos do Conselho de Estado
 * 国办发明电〔2025〕7号 (2026) e 国办发明电〔2026〕10号 (2027), em gov.cn.
 */
declare const DEEPSEEK_DEFAULT_HOLIDAYS: readonly string[];
/** Texto padrão do campo (uma data por linha). */
declare const DEEPSEEK_DEFAULT_HOLIDAYS_TEXT: string;
interface DeepseekModelTable {
    peak: PriceRates;
    offPeak: PriceRates;
}
/** `deepseek-flash` = DeepSeek-V4.1-Flash; `deepseek-v4-pro` = DeepSeek-V4-Pro. */
declare const DEEPSEEK_TABLE: Record<string, DeepseekModelTable>;
declare function deepseekTableModel(model: string): string | null;
/** Data `AAAA-MM-DD` no calendário de Pequim. */
declare function beijingDateKey(at: Date): string;
/** Lê a lista editável (uma data `AAAA-MM-DD` por linha, vírgula ou espaço); ignora o que não é data. */
declare function parseHolidayList(text: string | null | undefined): Set<string>;
declare function isDeepseekPeak(at: Date, holidays?: ReadonlySet<string>): boolean;
/** Preço do modelo no instante (pico ou fora de pico); `null` para modelo fora da tabela. */
declare function deepseekPrice(model: string, at: Date, holidays?: ReadonlySet<string>): ModelPrice | null;

export { DEEPSEEK_DEFAULT_HOLIDAYS, DEEPSEEK_DEFAULT_HOLIDAYS_TEXT, DEEPSEEK_PRICING_URL, DEEPSEEK_TABLE, beijingDateKey, deepseekPrice, deepseekTableModel, isDeepseekPeak, parseHolidayList };
