import { z } from "zod";
export declare const goStatusSchema: z.ZodObject<{
    product: z.ZodString;
    useBalance: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
    access: z.ZodObject<{
        startsAt: z.ZodISODateTime;
        endsAt: z.ZodISODateTime;
        meters: z.ZodObject<{
            fiveHour: z.ZodObject<{
                resetsAt: z.ZodOptional<z.ZodNullable<z.ZodISODateTime>>;
                limitMicroCents: z.ZodCoercedNumber<unknown>;
                usedMicroCents: z.ZodCoercedNumber<unknown>;
            }, z.core.$strip>;
            week: z.ZodObject<{
                resetsAt: z.ZodOptional<z.ZodNullable<z.ZodISODateTime>>;
                limitMicroCents: z.ZodCoercedNumber<unknown>;
                usedMicroCents: z.ZodCoercedNumber<unknown>;
            }, z.core.$strip>;
            month: z.ZodObject<{
                resetsAt: z.ZodOptional<z.ZodNullable<z.ZodISODateTime>>;
                limitMicroCents: z.ZodCoercedNumber<unknown>;
                usedMicroCents: z.ZodCoercedNumber<unknown>;
            }, z.core.$strip>;
        }, z.core.$strip>;
    }, z.core.$strip>;
}, z.core.$strip>;
export type GoStatus = z.infer<typeof goStatusSchema>;
export declare const goModelsPageSchema: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        model: z.ZodString;
        totalCostMicroCents: z.ZodCoercedNumber<unknown>;
    }, z.core.$strip>>;
    pageInfo: z.ZodOptional<z.ZodObject<{
        page: z.ZodCoercedNumber<unknown>;
        pageCount: z.ZodCoercedNumber<unknown>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const goCostByDaySchema: z.ZodArray<z.ZodObject<{
    date: z.ZodString;
    totalCostMicroCents: z.ZodCoercedNumber<unknown>;
}, z.core.$strip>>;
