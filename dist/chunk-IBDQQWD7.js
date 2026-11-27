// src/core/schedule.ts
var SCHEDULE_TIMEZONE = "America/Sao_Paulo";
var SCHEDULE_TYPE_LABELS = {
  interval: "A cada intervalo",
  daily: "Diariamente",
  weekly: "Semanalmente",
  monthly: "Mensalmente"
};
var WEEKDAY_LABELS = ["Domingo", "Segunda", "Ter\xE7a", "Quarta", "Quinta", "Sexta", "S\xE1bado"];
var WEEKDAY_SHORT_LABELS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "S\xE1b"];
var TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
var SECOND_MS = 1e3;
var MINUTE_MS = 6e4;
var MIN_INTERVAL_SECONDS = 10;
var MAX_INTERVAL_SECONDS = 3600;
function isSecondsSchedule(schedule) {
  return schedule.type === "interval" && "seconds" in schedule && typeof schedule.seconds === "number";
}
function intervalMs(schedule) {
  if (schedule.type !== "interval") return null;
  if (isSecondsSchedule(schedule)) return Math.max(1, Math.floor(schedule.seconds)) * SECOND_MS;
  return Math.max(1, Math.floor(schedule.minutes)) * MINUTE_MS;
}
var DAY_MS = 24 * 60 * MINUTE_MS;
function isValidTime(time) {
  return TIME_RE.test(time);
}
function validateSchedule(schedule) {
  switch (schedule.type) {
    case "interval":
      if (isSecondsSchedule(schedule)) {
        if (!Number.isInteger(schedule.seconds) || schedule.seconds < MIN_INTERVAL_SECONDS || schedule.seconds > MAX_INTERVAL_SECONDS) {
          return `O intervalo deve ser um n\xFAmero inteiro de segundos entre ${MIN_INTERVAL_SECONDS} e ${MAX_INTERVAL_SECONDS}`;
        }
        return null;
      }
      if (!Number.isInteger(schedule.minutes) || schedule.minutes < 1 || schedule.minutes > 7 * 24 * 60) {
        return "O intervalo deve ser um n\xFAmero inteiro de minutos entre 1 e 10080";
      }
      return null;
    case "daily":
      return isValidTime(schedule.time) ? null : "Informe um hor\xE1rio v\xE1lido (HH:mm)";
    case "weekly":
      if (!isValidTime(schedule.time)) return "Informe um hor\xE1rio v\xE1lido (HH:mm)";
      if (schedule.days.length === 0) return "Selecione ao menos um dia da semana";
      if (schedule.days.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) return "Dia da semana inv\xE1lido";
      return null;
    case "monthly":
      if (!isValidTime(schedule.time)) return "Informe um hor\xE1rio v\xE1lido (HH:mm)";
      if (!Number.isInteger(schedule.day) || schedule.day < 1 || schedule.day > 31) {
        return "O dia do m\xEAs deve estar entre 1 e 31";
      }
      return null;
  }
}
var partsFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: SCHEDULE_TIMEZONE,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  weekday: "short",
  hourCycle: "h23"
});
var WEEKDAY_INDEX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
function zonedParts(date) {
  const map = {};
  for (const part of partsFormatter.formatToParts(date)) map[part.type] = part.value;
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: Number(map.hour) % 24,
    minute: Number(map.minute),
    weekday: WEEKDAY_INDEX[map.weekday] ?? 0
  };
}
function zoneOffsetMs(date) {
  const p = zonedParts(date);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
  const truncated = Math.floor(date.getTime() / MINUTE_MS) * MINUTE_MS;
  return asUtc - truncated;
}
function zonedWallTimeToDate(year, month, day, hour, minute) {
  const guess = Date.UTC(year, month - 1, day, hour, minute);
  const first = guess - zoneOffsetMs(new Date(guess));
  return new Date(guess - zoneOffsetMs(new Date(first)));
}
function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}
function parseTime(time) {
  const [h, m] = time.split(":").map(Number);
  return { hour: h, minute: m };
}
function nextRunAt(schedule, from) {
  const fromMs = from.getTime();
  if (schedule.type === "interval") {
    const step = intervalMs(schedule) ?? MINUTE_MS;
    return new Date((Math.floor(fromMs / step) + 1) * step);
  }
  const { hour, minute } = parseTime(schedule.time);
  const today = zonedParts(from);
  if (schedule.type === "monthly") {
    for (let offset = 0; offset < 14; offset++) {
      const monthIndex = today.month - 1 + offset;
      const year = today.year + Math.floor(monthIndex / 12);
      const month = monthIndex % 12 + 1;
      const day = Math.min(schedule.day, daysInMonth(year, month));
      const candidate = zonedWallTimeToDate(year, month, day, hour, minute);
      if (candidate.getTime() > fromMs) return candidate;
    }
    throw new Error("N\xE3o foi poss\xEDvel calcular a pr\xF3xima execu\xE7\xE3o mensal");
  }
  const allowedDays = schedule.type === "weekly" ? new Set(schedule.days) : null;
  const baseNoonUtc = Date.UTC(today.year, today.month - 1, today.day, 12);
  for (let offset = 0; offset < 8; offset++) {
    const dayParts = new Date(baseNoonUtc + offset * DAY_MS);
    const y = dayParts.getUTCFullYear();
    const m = dayParts.getUTCMonth() + 1;
    const d = dayParts.getUTCDate();
    const weekday = dayParts.getUTCDay();
    if (allowedDays && !allowedDays.has(weekday)) continue;
    const candidate = zonedWallTimeToDate(y, m, d, hour, minute);
    if (candidate.getTime() > fromMs) return candidate;
  }
  throw new Error("N\xE3o foi poss\xEDvel calcular a pr\xF3xima execu\xE7\xE3o");
}
function describeSeconds(seconds) {
  if (seconds % 60 === 0) return describeInterval(seconds / 60);
  return `A cada ${seconds} segundos`;
}
function describeInterval(minutes) {
  if (minutes % (24 * 60) === 0) {
    const days = minutes / (24 * 60);
    return days === 1 ? "A cada dia" : `A cada ${days} dias`;
  }
  if (minutes % 60 === 0) {
    const hours = minutes / 60;
    return hours === 1 ? "A cada hora" : `A cada ${hours} horas`;
  }
  return minutes === 1 ? "A cada minuto" : `A cada ${minutes} minutos`;
}
function joinPt(items) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} e ${items[items.length - 1]}`;
}
function describeSchedule(schedule) {
  switch (schedule.type) {
    case "interval":
      return isSecondsSchedule(schedule) ? describeSeconds(schedule.seconds) : describeInterval(schedule.minutes);
    case "daily":
      return `Todos os dias \xE0s ${schedule.time}`;
    case "weekly": {
      const days = [...new Set(schedule.days)].sort((a, b) => a - b);
      if (days.length === 7) return `Todos os dias \xE0s ${schedule.time}`;
      if (days.length === 5 && days.every((d) => d >= 1 && d <= 5)) return `De segunda a sexta \xE0s ${schedule.time}`;
      return `${joinPt(days.map((d) => WEEKDAY_LABELS[d] ?? "?"))} \xE0s ${schedule.time}`;
    }
    case "monthly":
      return `Todo dia ${schedule.day} do m\xEAs \xE0s ${schedule.time}`;
  }
}
function scheduleSignature(schedule) {
  switch (schedule.type) {
    case "interval":
      return isSecondsSchedule(schedule) ? `interval:${schedule.seconds}s` : `interval:${schedule.minutes}`;
    case "daily":
      return `daily:${schedule.time}`;
    case "weekly":
      return `weekly:${[...new Set(schedule.days)].sort((a, b) => a - b).join(",")}@${schedule.time}`;
    case "monthly":
      return `monthly:${schedule.day}@${schedule.time}`;
  }
}

export { MAX_INTERVAL_SECONDS, MIN_INTERVAL_SECONDS, SCHEDULE_TIMEZONE, SCHEDULE_TYPE_LABELS, WEEKDAY_LABELS, WEEKDAY_SHORT_LABELS, describeSchedule, intervalMs, isSecondsSchedule, isValidTime, nextRunAt, scheduleSignature, validateSchedule, zonedWallTimeToDate };
