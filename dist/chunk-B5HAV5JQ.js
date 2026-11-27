import { z } from 'zod';

// src/integrations/ia/features/opencode-quota/go-schemas.ts
var micro = z.coerce.number().finite().nonnegative();
var instant = z.iso.datetime({ offset: true });
var meterSchema = z.object({
  resetsAt: instant.nullish(),
  limitMicroCents: z.coerce.number().finite().positive(),
  usedMicroCents: micro
});
var goStatusSchema = z.object({
  product: z.string().min(1),
  access: z.object({
    startsAt: instant,
    endsAt: instant,
    meters: z.object({ fiveHour: meterSchema, week: meterSchema, month: meterSchema })
  })
});
var goModelsPageSchema = z.object({
  items: z.array(z.object({ model: z.string().min(1), totalCostMicroCents: micro })),
  pageInfo: z.object({ page: z.coerce.number(), pageCount: z.coerce.number() }).optional()
});
var goCostByDaySchema = z.array(z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), totalCostMicroCents: micro }));

export { goCostByDaySchema, goModelsPageSchema, goStatusSchema };
