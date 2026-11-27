/** Sem host configurado, os envios são simulados (apenas logados). */
export declare const isMockMode: () => Promise<boolean>;
export declare const getSmtpConfig: () => Promise<{
    host: string | undefined;
    port: number;
    from: string | undefined;
    mock: boolean;
}>;
export declare const verifyConnection: () => Promise<void>;
export declare const sendEmail: (to: string, subject: string, html: string) => Promise<void>;
