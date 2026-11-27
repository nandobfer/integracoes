import { z } from 'zod';

/**
 * Snapshot v6 do `opencode-quota`, a resposta do RPC `refresh` (`{ snapshot }`). Tolerante: campos
 * desconhecidos passam e quase tudo é opcional, para uma versão nova do plugin não derrubar o painel.
 */
declare const amountSchema: z.ZodObject<{
    decimal: z.ZodString;
    unit: z.ZodOptional<z.ZodObject<{
        kind: z.ZodString;
        code: z.ZodOptional<z.ZodString>;
        unit: z.ZodOptional<z.ZodString>;
        symbol: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>>;
}, z.core.$loose>;
declare const snapshotRowSchema: z.ZodObject<{
    id: z.ZodOptional<z.ZodString>;
    providerId: z.ZodOptional<z.ZodString>;
    account: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    label: z.ZodOptional<z.ZodString>;
    window: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    percentRemaining: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    used: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        decimal: z.ZodString;
        unit: z.ZodOptional<z.ZodObject<{
            kind: z.ZodString;
            code: z.ZodOptional<z.ZodString>;
            unit: z.ZodOptional<z.ZodString>;
            symbol: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>>;
    }, z.core.$loose>>>;
    limit: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        decimal: z.ZodString;
        unit: z.ZodOptional<z.ZodObject<{
            kind: z.ZodString;
            code: z.ZodOptional<z.ZodString>;
            unit: z.ZodOptional<z.ZodString>;
            symbol: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>>;
    }, z.core.$loose>>>;
    remaining: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        decimal: z.ZodString;
        unit: z.ZodOptional<z.ZodObject<{
            kind: z.ZodString;
            code: z.ZodOptional<z.ZodString>;
            unit: z.ZodOptional<z.ZodString>;
            symbol: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>>;
    }, z.core.$loose>>>;
    amount: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        decimal: z.ZodString;
        unit: z.ZodOptional<z.ZodObject<{
            kind: z.ZodString;
            code: z.ZodOptional<z.ZodString>;
            unit: z.ZodOptional<z.ZodString>;
            symbol: z.ZodOptional<z.ZodString>;
        }, z.core.$loose>>;
    }, z.core.$loose>>>;
    flag: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
    text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    resetsAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$loose>;
declare const snapshotErrorSchema: z.ZodObject<{
    code: z.ZodString;
    status: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    retryAtMs: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    tool: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    missing: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
}, z.core.$loose>;
declare const snapshotProviderSchema: z.ZodObject<{
    providerId: z.ZodString;
    label: z.ZodOptional<z.ZodString>;
    rows: z.ZodDefault<z.ZodArray<z.ZodObject<{
        id: z.ZodOptional<z.ZodString>;
        providerId: z.ZodOptional<z.ZodString>;
        account: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        label: z.ZodOptional<z.ZodString>;
        window: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        percentRemaining: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        used: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            decimal: z.ZodString;
            unit: z.ZodOptional<z.ZodObject<{
                kind: z.ZodString;
                code: z.ZodOptional<z.ZodString>;
                unit: z.ZodOptional<z.ZodString>;
                symbol: z.ZodOptional<z.ZodString>;
            }, z.core.$loose>>;
        }, z.core.$loose>>>;
        limit: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            decimal: z.ZodString;
            unit: z.ZodOptional<z.ZodObject<{
                kind: z.ZodString;
                code: z.ZodOptional<z.ZodString>;
                unit: z.ZodOptional<z.ZodString>;
                symbol: z.ZodOptional<z.ZodString>;
            }, z.core.$loose>>;
        }, z.core.$loose>>>;
        remaining: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            decimal: z.ZodString;
            unit: z.ZodOptional<z.ZodObject<{
                kind: z.ZodString;
                code: z.ZodOptional<z.ZodString>;
                unit: z.ZodOptional<z.ZodString>;
                symbol: z.ZodOptional<z.ZodString>;
            }, z.core.$loose>>;
        }, z.core.$loose>>>;
        amount: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            decimal: z.ZodString;
            unit: z.ZodOptional<z.ZodObject<{
                kind: z.ZodString;
                code: z.ZodOptional<z.ZodString>;
                unit: z.ZodOptional<z.ZodString>;
                symbol: z.ZodOptional<z.ZodString>;
            }, z.core.$loose>>;
        }, z.core.$loose>>>;
        flag: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
        text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        resetsAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$loose>>>;
    okAtMs: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    checkedAtMs: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    error: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        code: z.ZodString;
        status: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        retryAtMs: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        tool: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        missing: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
    }, z.core.$loose>>>;
    refreshing: z.ZodOptional<z.ZodBoolean>;
}, z.core.$loose>;
declare const quotaSnapshotSchema: z.ZodObject<{
    version: z.ZodLiteral<6>;
    providers: z.ZodArray<z.ZodObject<{
        providerId: z.ZodString;
        label: z.ZodOptional<z.ZodString>;
        rows: z.ZodDefault<z.ZodArray<z.ZodObject<{
            id: z.ZodOptional<z.ZodString>;
            providerId: z.ZodOptional<z.ZodString>;
            account: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            label: z.ZodOptional<z.ZodString>;
            window: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            percentRemaining: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            used: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                decimal: z.ZodString;
                unit: z.ZodOptional<z.ZodObject<{
                    kind: z.ZodString;
                    code: z.ZodOptional<z.ZodString>;
                    unit: z.ZodOptional<z.ZodString>;
                    symbol: z.ZodOptional<z.ZodString>;
                }, z.core.$loose>>;
            }, z.core.$loose>>>;
            limit: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                decimal: z.ZodString;
                unit: z.ZodOptional<z.ZodObject<{
                    kind: z.ZodString;
                    code: z.ZodOptional<z.ZodString>;
                    unit: z.ZodOptional<z.ZodString>;
                    symbol: z.ZodOptional<z.ZodString>;
                }, z.core.$loose>>;
            }, z.core.$loose>>>;
            remaining: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                decimal: z.ZodString;
                unit: z.ZodOptional<z.ZodObject<{
                    kind: z.ZodString;
                    code: z.ZodOptional<z.ZodString>;
                    unit: z.ZodOptional<z.ZodString>;
                    symbol: z.ZodOptional<z.ZodString>;
                }, z.core.$loose>>;
            }, z.core.$loose>>>;
            amount: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                decimal: z.ZodString;
                unit: z.ZodOptional<z.ZodObject<{
                    kind: z.ZodString;
                    code: z.ZodOptional<z.ZodString>;
                    unit: z.ZodOptional<z.ZodString>;
                    symbol: z.ZodOptional<z.ZodString>;
                }, z.core.$loose>>;
            }, z.core.$loose>>>;
            flag: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
            text: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            resetsAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$loose>>>;
        okAtMs: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        checkedAtMs: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        error: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            code: z.ZodString;
            status: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            retryAtMs: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            tool: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            missing: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
        }, z.core.$loose>>>;
        refreshing: z.ZodOptional<z.ZodBoolean>;
    }, z.core.$loose>>;
}, z.core.$loose>;
/** Resposta do método `refresh` do RPC. */
declare const quotaRpcOutputSchema: z.ZodObject<{
    snapshot: z.ZodUnknown;
}, z.core.$loose>;
type QuotaSnapshot = z.infer<typeof quotaSnapshotSchema>;
type QuotaSnapshotProvider = z.infer<typeof snapshotProviderSchema>;
type QuotaSnapshotRow = z.infer<typeof snapshotRowSchema>;
type QuotaSnapshotError = z.infer<typeof snapshotErrorSchema>;
type QuotaAmount = z.infer<typeof amountSchema>;
/**
 * Preferência do painel salva no navegador: card recolhido e ids dos provedores recolhidos (provedor
 * novo nasce expandido). `collapsedProviders` tem padrão para aceitar o formato antigo `{ collapsed }`.
 */
declare const quotaPanelPrefsSchema: z.ZodObject<{
    collapsed: z.ZodBoolean;
    collapsedProviders: z.ZodDefault<z.ZodArray<z.ZodString>>;
}, z.core.$strip>;
type QuotaPanelPrefs = z.infer<typeof quotaPanelPrefsSchema>;

export { type QuotaAmount, type QuotaPanelPrefs, type QuotaSnapshot, type QuotaSnapshotError, type QuotaSnapshotProvider, type QuotaSnapshotRow, quotaPanelPrefsSchema, quotaRpcOutputSchema, quotaSnapshotSchema };
