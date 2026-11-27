import { z } from 'zod';

// src/integrations/ia/features/opencode-quota/schemas.ts
var amountSchema = z.looseObject({
  decimal: z.string(),
  unit: z.looseObject({ kind: z.string(), code: z.string().optional(), unit: z.string().optional(), symbol: z.string().optional() }).optional()
});
var snapshotRowSchema = z.looseObject({
  id: z.string().optional(),
  providerId: z.string().optional(),
  account: z.string().nullish(),
  label: z.string().optional(),
  window: z.string().nullish(),
  percentRemaining: z.number().nullish(),
  used: amountSchema.nullish(),
  limit: amountSchema.nullish(),
  remaining: amountSchema.nullish(),
  amount: amountSchema.nullish(),
  flag: z.boolean().nullish(),
  text: z.string().nullish(),
  resetsAt: z.string().nullish()
});
var snapshotErrorSchema = z.looseObject({
  code: z.string(),
  status: z.number().nullish(),
  retryAtMs: z.number().nullish(),
  tool: z.string().nullish(),
  missing: z.boolean().nullish()
});
var snapshotProviderSchema = z.looseObject({
  providerId: z.string(),
  label: z.string().optional(),
  rows: z.array(snapshotRowSchema).default([]),
  okAtMs: z.number().nullish(),
  checkedAtMs: z.number().nullish(),
  error: snapshotErrorSchema.nullish(),
  refreshing: z.boolean().optional()
});
var quotaSnapshotSchema = z.looseObject({
  version: z.literal(6),
  providers: z.array(snapshotProviderSchema)
});
var quotaRpcOutputSchema = z.looseObject({ snapshot: z.unknown() });
var quotaPanelPrefsSchema = z.object({ collapsed: z.boolean(), collapsedProviders: z.array(z.string()).default([]) });

export { quotaPanelPrefsSchema, quotaRpcOutputSchema, quotaSnapshotSchema };
