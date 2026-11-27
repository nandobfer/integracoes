import { validateSchedule } from './chunk-J7Z7WAFM.js';
import { SESSION_RETENTION_DAYS_MIN, SESSION_RETENTION_DAYS_MAX } from './chunk-ILHFZSDW.js';
import { isValidPusherClientUrls, isValidPusherUrl } from './chunk-OJQAJMAB.js';
import { isCardManagedField } from './chunk-3XECGDTX.js';
import { z } from 'zod';

var TIME = z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Hor\xE1rio inv\xE1lido (HH:mm)");
var scheduleSchema = z.discriminatedUnion("type", [
  // Intervalo em minutos ou, só nas rotinas, em segundos (`seconds`, mínimo 10): exatamente um dos dois.
  z.object({ type: z.literal("interval"), minutes: z.number().int().optional(), seconds: z.number().int().optional() }).refine((value) => value.minutes === void 0 !== (value.seconds === void 0), "Informe o intervalo em minutos ou em segundos"),
  z.object({ type: z.literal("daily"), time: TIME }),
  z.object({ type: z.literal("weekly"), days: z.array(z.number().int()), time: TIME }),
  z.object({ type: z.literal("monthly"), day: z.number().int(), time: TIME })
]).transform((value) => {
  if (value.type !== "interval") return value;
  return value.seconds !== void 0 ? { type: "interval", seconds: value.seconds } : { type: "interval", minutes: value.minutes ?? 0 };
}).superRefine((schedule, ctx) => {
  const error = validateSchedule(schedule);
  if (error) ctx.addIssue({ code: "custom", message: error });
});
var JOB_ID = z.string().trim().min(1, "Informe o identificador da rotina").max(80).regex(/^[a-z0-9][a-z0-9-]*$/, "Use apenas letras min\xFAsculas, n\xFAmeros e h\xEDfen no identificador");
var cronJobSchema = z.object({
  id: JOB_ID,
  label: z.string().trim().min(1, "Informe o nome da rotina").max(120),
  kind: z.enum(["http", "internal"]),
  path: z.string().trim().optional(),
  schedule: scheduleSchema,
  enabled: z.boolean(),
  scope: z.enum(["pending", "all"]).optional(),
  retentionDays: z.number({ message: "Dias sem intera\xE7\xE3o: informe um n\xFAmero" }).int("Dias sem intera\xE7\xE3o: use um n\xFAmero inteiro").min(SESSION_RETENTION_DAYS_MIN, `Dias sem intera\xE7\xE3o: m\xEDnimo ${SESSION_RETENTION_DAYS_MIN}`).max(SESSION_RETENTION_DAYS_MAX, `Dias sem intera\xE7\xE3o: m\xE1ximo ${SESSION_RETENTION_DAYS_MAX}`).optional()
}).superRefine((job, ctx) => {
  if (job.kind === "http" && (!job.path || !job.path.startsWith("/api/"))) {
    ctx.addIssue({ code: "custom", path: ["path"], message: "O caminho deve come\xE7ar com /api/" });
  }
});
var cronJobsSchema = z.array(cronJobSchema).superRefine((jobs, ctx) => {
  const seen = /* @__PURE__ */ new Set();
  for (const [index, job] of jobs.entries()) {
    if (seen.has(job.id)) ctx.addIssue({ code: "custom", path: [index, "id"], message: `Rotina "${job.id}" duplicada` });
    seen.add(job.id);
  }
});
function publicFieldSchema(field) {
  switch (field.kind) {
    case "number": {
      let schema = z.number({ message: `${field.label}: informe um n\xFAmero` });
      if (field.min !== void 0) schema = schema.min(field.min, `${field.label}: m\xEDnimo ${field.min}`);
      if (field.max !== void 0) schema = schema.max(field.max, `${field.label}: m\xE1ximo ${field.max}`);
      return schema;
    }
    case "boolean":
      return z.boolean();
    case "cron-jobs":
      return cronJobsSchema;
    case "url":
      if (field.pusherClientUrls) {
        return z.string().trim().max(500).refine(
          (value) => value === "" || isValidPusherClientUrls(value),
          `${field.label}: informe um ou mais endere\xE7os ws(s)/http(s) separados por v\xEDrgula (ex.: ws://host:6001, wss://dominio/soketi)`
        );
      }
      return z.string().trim().max(500).refine((value) => value === "" || /^(https?|wss?):\/\/[^\s]+$/i.test(value), `${field.label}: URL inv\xE1lida`).refine(
        (value) => value === "" || !field.urlOriginOnly || isValidPusherUrl(value),
        `${field.label}: informe s\xF3 esquema, host e porta (ex.: wss://host:443), sem caminho`
      );
    case "textarea":
      return z.string().trim().max(2e3, `${field.label}: m\xE1ximo de 2000 caracteres`);
    case "select":
    case "segmented": {
      const values = (field.options ?? []).map((option) => option.value);
      return z.string().refine((value) => values.includes(value), `${field.label}: op\xE7\xE3o inv\xE1lida`);
    }
    case "token":
      return z.string().trim().max(500, `${field.label}: m\xE1ximo de 500 caracteres`);
    default:
      return z.string().trim().max(500, `${field.label}: m\xE1ximo de 500 caracteres`);
  }
}
var swaggerUrlSchema = z.string().trim().max(2e3, "Documenta\xE7\xE3o Swagger: m\xE1ximo de 2000 caracteres").refine((value) => value === "" || /^https?:\/\/[^\s]+$/i.test(value), "Documenta\xE7\xE3o Swagger: informe uma URL http(s) v\xE1lida");
var secretActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("set"), value: z.string().min(1, "Informe o novo valor").max(4e3) }),
  z.object({ action: z.literal("clear") })
]);
function buildIntegrationUpdateSchema(def) {
  const publicShape = {};
  for (const field of def.publicFields) if (!isCardManagedField(field)) publicShape[field.key] = publicFieldSchema(field).optional();
  const secretShape = {};
  for (const field of def.secretFields) if (!isCardManagedField(field)) secretShape[field.key] = secretActionSchema.optional();
  return z.object({
    environment: z.enum(["interno", "externo"]).optional(),
    debugMode: z.boolean().optional(),
    swaggerUrl: swaggerUrlSchema.optional(),
    publicValues: z.object(publicShape).strict().optional(),
    secrets: z.object(secretShape).strict().optional()
  }).strict();
}

export { buildIntegrationUpdateSchema, cronJobSchema, cronJobsSchema, scheduleSchema, secretActionSchema, swaggerUrlSchema };
