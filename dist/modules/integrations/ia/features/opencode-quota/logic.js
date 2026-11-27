import { QUOTA_ERROR_MESSAGES, OPENCODE_QUOTA_STALE_MS, QUOTA_PROVIDER_NAMES } from '../../../../../chunk-GSEWZP56.js';
import { usageLevel, worstUsageLevel } from '../../../../../chunk-JVGRMSJT.js';
import { SCHEDULE_TIMEZONE } from '../../../../../chunk-IBDQQWD7.js';

// src/integrations/ia/features/opencode-quota/logic.ts
var isoOrNull = (value) => {
  if (!value) return null;
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? new Date(time).toISOString() : null;
};
function usedPercent(percentRemaining) {
  return Math.min(100, Math.max(0, Math.round(100 - percentRemaining)));
}
function quotaLevel(used) {
  return usageLevel(used);
}
var WINDOW_LABELS = { hourly: "Por hora", daily: "Di\xE1ria", weekly: "Semanal", monthly: "Mensal", yearly: "Anual", session: "Sess\xE3o" };
function windowLabel(row) {
  const label = row.label?.trim() || row.id?.split(".").pop() || "Quota";
  return WINDOW_LABELS[label.toLowerCase()] ?? label;
}
var numberFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
function formatAmount(amount) {
  const value = Number(amount.decimal);
  if (!Number.isFinite(value)) return null;
  const unit = amount.unit;
  if (unit?.kind === "currency" && unit.code) {
    try {
      return new Intl.NumberFormat("pt-BR", { style: "currency", currency: unit.code }).format(value);
    } catch {
      return `${numberFormat.format(value)} ${unit.code}`;
    }
  }
  if (unit?.kind === "count" && unit.unit) return `${numberFormat.format(value)} ${unit.unit}${value === 1 ? "" : "s"}`;
  if (unit?.kind === "custom" && unit.symbol) return `${unit.symbol}${numberFormat.format(value)}`;
  return numberFormat.format(value);
}
function rowValueText(row) {
  const text = row.text?.trim();
  if (text) return text;
  if (typeof row.flag === "boolean") return row.flag ? "Ativo" : "Inativo";
  if (row.amount) {
    const amount = formatAmount(row.amount);
    if (amount) return amount;
  }
  if (row.remaining) {
    const remaining = formatAmount(row.remaining);
    if (remaining) return `${remaining} ${Number(row.remaining.decimal) === 1 ? "restante" : "restantes"}`;
  }
  return null;
}
var timeFormat = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: SCHEDULE_TIMEZONE });
function quotaErrorMessage(error) {
  let message = QUOTA_ERROR_MESSAGES[error.code] ?? QUOTA_ERROR_MESSAGES.internal;
  if (error.code === "local_tool" && error.tool) message = error.missing ? `${error.tool} n\xE3o encontrado na m\xE1quina do OpenCode` : `Falha no ${error.tool}`;
  if (error.code === "rate_limited" && typeof error.retryAtMs === "number" && Number.isFinite(error.retryAtMs)) message = `${message}; tente ap\xF3s ${timeFormat.format(new Date(error.retryAtMs))}`;
  if (typeof error.status === "number") message = `${message} (HTTP ${error.status})`;
  return message;
}
function normalizeProvider(provider) {
  const rows = provider.rows ?? [];
  const error = provider.error ?? null;
  if (!rows.length && (!error || error.code === "not_configured")) return null;
  const windows = [];
  rows.forEach((row, index) => {
    const percent = typeof row.percentRemaining === "number" && Number.isFinite(row.percentRemaining) ? usedPercent(row.percentRemaining) : null;
    const value = percent === null ? rowValueText(row) : null;
    if (percent === null && value === null) return;
    windows.push({
      id: `${row.id ?? `${provider.providerId}.${index}`}${row.account ? `:${row.account}` : ""}`,
      label: windowLabel(row),
      account: row.account ?? null,
      usedPercent: percent,
      value,
      resetAt: isoOrNull(row.resetsAt)
    });
  });
  if (!windows.length && !error) return null;
  const status = !error ? "ok" : windows.length ? "partial" : "error";
  const name = QUOTA_PROVIDER_NAMES[provider.providerId] ?? (provider.label?.trim() || provider.providerId);
  return { id: provider.providerId, name, status, errors: error ? [quotaErrorMessage(error)] : [], windows };
}
function snapshotCheckedAt(snapshot) {
  const times = snapshot.providers.flatMap((provider) => [provider.okAtMs, provider.checkedAtMs]).filter((value) => typeof value === "number" && Number.isFinite(value));
  return times.length ? new Date(Math.max(...times)).toISOString() : null;
}
function normalizeQuotaSnapshot(snapshot, checkedAt) {
  const providers = snapshot.providers.map(normalizeProvider).filter((provider) => provider !== null);
  return { state: "ok", message: null, exportedAt: snapshotCheckedAt(snapshot), checkedAt: checkedAt.toISOString(), providers };
}
function summaryWindows(provider) {
  const byAccount = /* @__PURE__ */ new Map();
  for (const window of provider.windows) {
    const group = byAccount.get(window.account);
    if (group) group.push(window);
    else byAccount.set(window.account, [window]);
  }
  const picked = [];
  for (const windows of byAccount.values()) {
    const chosen = windows.find((window) => window.usedPercent !== null) ?? windows.find((window) => window.value !== null);
    if (chosen) picked.push(chosen);
  }
  return picked;
}
function hasMultipleAccounts(provider) {
  return new Set(provider.windows.map((window) => window.account)).size > 1;
}
function summaryLabel(provider, window, multiAccount) {
  const name = multiAccount && window.account ? `${provider.name} (${window.account})` : provider.name;
  return `${name} \xB7 ${window.label}`;
}
function keepLastGoodWindows(lastGood, next) {
  if (next.state !== "ok" || !lastGood || lastGood.state !== "ok") return next;
  let changed = false;
  const providers = next.providers.map((provider) => {
    if (provider.windows.length) return provider;
    const previous = lastGood.providers.find((item) => item.id === provider.id);
    if (!previous?.windows.length) return provider;
    changed = true;
    return { ...provider, status: "partial", windows: previous.windows };
  });
  return changed ? { ...next, providers } : next;
}
function formatResetIn(resetAt, now) {
  const ms = new Date(resetAt).getTime() - now;
  if (!Number.isFinite(ms) || ms <= 0) return "reiniciando\u2026";
  const minutes = Math.max(1, Math.ceil(ms / 6e4));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor(minutes % 1440 / 60);
  const rest = minutes % 60;
  if (days > 0) return hours > 0 ? `${days} d ${hours} h` : `${days} d`;
  if (hours > 0) return rest > 0 ? `${hours} h ${rest} min` : `${hours} h`;
  return `${rest} min`;
}
function isQuotaStale(exportedAt, now) {
  if (!exportedAt) return false;
  return now - new Date(exportedAt).getTime() > OPENCODE_QUOTA_STALE_MS;
}
function quotaHash(dto) {
  return JSON.stringify([dto.state, dto.message, dto.providers]);
}
function visibleQuotaWindows(dto, prefs) {
  if (dto.state !== "ok") return [];
  return dto.providers.flatMap((provider) => {
    const collapsed = prefs.collapsedProviders.includes(provider.id);
    if (prefs.collapsed) return collapsed ? [] : summaryWindows(provider);
    return collapsed ? summaryWindows(provider) : provider.windows;
  });
}
function visibleQuotaLevel(dto, prefs, now) {
  if (!dto || dto.state !== "ok" || isQuotaStale(dto.exportedAt, now)) return null;
  const percents = visibleQuotaWindows(dto, prefs).flatMap((window) => window.usedPercent === null ? [] : [window.usedPercent]);
  return worstUsageLevel(percents.map(usageLevel));
}

export { formatResetIn, hasMultipleAccounts, isQuotaStale, keepLastGoodWindows, normalizeQuotaSnapshot, quotaErrorMessage, quotaHash, quotaLevel, rowValueText, snapshotCheckedAt, summaryLabel, summaryWindows, usedPercent, visibleQuotaLevel, visibleQuotaWindows };
