import { z } from 'zod';

declare const secretActionSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    action: z.ZodLiteral<"set">;
    value: z.ZodString;
}, z.core.$strip>, z.ZodObject<{
    action: z.ZodLiteral<"clear">;
}, z.core.$strip>], "action">;
type SecretAction = z.infer<typeof secretActionSchema>;
interface IntegrationUpdateInput {
    environment?: "interno" | "externo";
    debugMode?: boolean;
    /** `""` limpa. */
    swaggerUrl?: string;
    publicValues?: Record<string, unknown>;
    secrets?: Record<string, SecretAction | undefined>;
}

export type { IntegrationUpdateInput as I, SecretAction as S };
