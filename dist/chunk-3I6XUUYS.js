// src/core/log-format.ts
var ANSI = {
  reset: "\x1B[0m",
  dim: "\x1B[2m",
  bold: "\x1B[1m",
  red: "\x1B[31m",
  green: "\x1B[32m",
  yellow: "\x1B[33m",
  blue: "\x1B[34m",
  magenta: "\x1B[35m",
  cyan: "\x1B[36m",
  gray: "\x1B[90m"
};
var LEVEL_STYLE = {
  info: { label: "INFO ", color: ANSI.blue },
  step: { label: "STEP ", color: ANSI.cyan },
  request: { label: "REQ \u2192", color: ANSI.magenta },
  response: { label: "RES \u2190", color: ANSI.magenta },
  success: { label: "OK   ", color: ANSI.green },
  warn: { label: "WARN ", color: ANSI.yellow },
  error: { label: "ERROR", color: ANSI.red }
};
function pad(n, size = 2) {
  return String(n).padStart(size, "0");
}
function formatLogTimestamp(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const local = new Date(date.getTime() - 3 * 60 * 60 * 1e3);
  return `${local.getUTCFullYear()}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())} ${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}:${pad(local.getUTCSeconds())}.` + pad(local.getUTCMilliseconds(), 3);
}
function stringifyLogData(data, maxLength = 4e3) {
  if (data === void 0) return "";
  let text;
  try {
    text = typeof data === "string" ? data : JSON.stringify(data);
  } catch {
    text = String(data);
  }
  return text.length > maxLength ? `${text.slice(0, maxLength)}\u2026 (+${text.length - maxLength} caracteres)` : text;
}
function formatLogLine(line, options = {}) {
  const color = options.color !== false;
  const style = LEVEL_STYLE[line.level] ?? LEVEL_STYLE.info;
  const c = (code, text) => color ? `${code}${text}${ANSI.reset}` : text;
  const tag = options.tag ?? line.integrationId.toUpperCase();
  const data = stringifyLogData(line.data);
  return [
    c(ANSI.gray, `[${formatLogTimestamp(line.ts)}]`),
    c(`${ANSI.bold}${ANSI.cyan}`, `[${tag}]`),
    c(`${ANSI.bold}${style.color}`, style.label),
    line.level === "error" ? c(ANSI.red, line.message) : line.level === "success" ? c(ANSI.green, line.message) : line.message,
    data ? c(ANSI.dim, data) : ""
  ].filter(Boolean).join(" ");
}
var SENSITIVE_KEY_RE = /pass(word)?|senha|secret|token|authorization|api[-_]?key|access[-_]?key|credential|cookie/i;
var MASK = "\u2022\u2022\u2022\u2022\u2022\u2022";
function maskSensitive(value, knownSecrets = [], depth = 0) {
  if (depth > 8) return "[profundidade m\xE1xima]";
  if (typeof value === "string") {
    let out = value;
    for (const secret of knownSecrets) {
      if (secret && secret.length >= 4) out = out.split(secret).join(MASK);
    }
    return out;
  }
  if (Array.isArray(value)) return value.slice(0, 50).map((item) => maskSensitive(item, knownSecrets, depth + 1));
  if (value instanceof Error) {
    return { name: value.name, message: maskSensitive(value.message, knownSecrets, depth + 1) };
  }
  if (value && typeof value === "object") {
    const out = {};
    for (const [key, item] of Object.entries(value)) {
      out[key] = SENSITIVE_KEY_RE.test(key) && item !== void 0 && item !== null && item !== "" ? MASK : maskSensitive(item, knownSecrets, depth + 1);
    }
    return out;
  }
  return value;
}

export { MASK, formatLogLine, formatLogTimestamp, maskSensitive, stringifyLogData };
