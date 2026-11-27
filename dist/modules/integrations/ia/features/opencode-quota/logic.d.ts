import { QuotaSnapshot, QuotaSnapshotError, QuotaSnapshotRow, QuotaPanelPrefs } from './schemas.js';
import { QuotaProviderDto, OpencodeQuotaDto, QuotaLevel, QuotaWindowDto } from './types.js';
import 'zod';

/** Percentual usado a partir do restante, inteiro entre 0 e 100. */
declare function usedPercent(percentRemaining: number): number;
declare function quotaLevel(used: number): QuotaLevel;
/** Texto da linha sem %: `text` → `flag` (Ativo/Inativo) → `amount` → `remaining` ("… restante(s)"). */
declare function rowValueText(row: QuotaSnapshotRow): string | null;
/** Erro do provedor em pt-BR pelo código do plugin; `rate_limited` com "tente após HH:mm"; status HTTP no fim. */
declare function quotaErrorMessage(error: QuotaSnapshotError): string;
/**
 * Instante (ISO) da consulta mais recente a algum provedor (`okAtMs`/`checkedAtMs`): o "Desatualizado"
 * aparece quando o OpenCode não consulta nenhum provedor há mais de 30 min.
 */
declare function snapshotCheckedAt(snapshot: QuotaSnapshot): string | null;
/** Snapshot v6 do plugin → DTO da UI, na ordem do snapshot; provedores sem nada a mostrar somem. */
declare function normalizeQuotaSnapshot(snapshot: QuotaSnapshot, checkedAt: Date): OpencodeQuotaDto;
/**
 * Janelas-resumo do provedor (card recolhido e provedor recolhido): uma por conta, na ordem do
 * export — a primeira com % (quase sempre a de 5h) ou, sem nenhuma, a primeira linha de valor.
 * Conta só com erro não entra.
 */
declare function summaryWindows(provider: QuotaProviderDto): QuotaWindowDto[];
/** O provedor tem janelas de mais de uma conta (o rótulo do resumo passa a citar a conta). */
declare function hasMultipleAccounts(provider: QuotaProviderDto): boolean;
/** Rótulo da barra-resumo: "Anthropic · 5h" ou, com várias contas, "Anthropic (pro) · 5h". */
declare function summaryLabel(provider: QuotaProviderDto, window: QuotaWindowDto, multiAccount: boolean): string;
/**
 * O snapshot v6 já guarda as últimas linhas boas de cada provedor; quando ainda assim um provedor
 * vem só com o erro (ex.: o plugin reiniciou sem o arquivo de estado), mantém as janelas da última
 * leitura boa desse provedor como `partial`, com o erro atual de aviso. Só mescla com uma leitura
 * `ok`; provedor que sumiu não volta e leitura com janelas substitui as antigas.
 */
declare function keepLastGoodWindows(lastGood: OpencodeQuotaDto | null, next: OpencodeQuotaDto): OpencodeQuotaDto;
/** "2 h 15 min", "3 d 4 h", "12 min"; reset no passado vira "reiniciando…". */
declare function formatResetIn(resetAt: string, now: number): string;
/** O plugin não consulta nenhum provedor há mais de 30 min. */
declare function isQuotaStale(exportedAt: string | null, now: number): boolean;
/** Assinatura do que a tela mostra (sem os instantes de leitura): muda → evento em tempo real. */
declare function quotaHash(dto: OpencodeQuotaDto): string;
/**
 * Janelas que o painel da quota mostra com a preferência salva: bloco expandido, todas as janelas dos
 * provedores expandidos e as barras-resumo dos recolhidos; bloco recolhido, as barras-resumo dos
 * provedores não recolhidos. Só leitura `ok`.
 */
declare function visibleQuotaWindows(dto: OpencodeQuotaDto, prefs: QuotaPanelPrefs): QuotaWindowDto[];
/**
 * Pior faixa entre as barras com % visíveis (bolinha da quota na barra lateral); `null` (cinza) sem
 * dado confiável: sem leitura, estado diferente de `ok`, quota desatualizada ou nenhuma barra com %.
 */
declare function visibleQuotaLevel(dto: OpencodeQuotaDto | undefined | null, prefs: QuotaPanelPrefs, now: number): QuotaLevel | null;

export { formatResetIn, hasMultipleAccounts, isQuotaStale, keepLastGoodWindows, normalizeQuotaSnapshot, quotaErrorMessage, quotaHash, quotaLevel, rowValueText, snapshotCheckedAt, summaryLabel, summaryWindows, usedPercent, visibleQuotaLevel, visibleQuotaWindows };
