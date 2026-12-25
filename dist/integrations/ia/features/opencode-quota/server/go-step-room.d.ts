/**
 * Espaço da próxima chamada na cota do OpenCode Go (OPE-277), para quem não pode gastar além da assinatura. Lê a conta da
 * própria chave na hora, sem cópia em memória, e só libera com "Use balance" desligado e o pior caso da chamada dentro do que
 * resta nas três janelas: assim a chamada cabe na cota mesmo que a opção mude logo depois da leitura.
 */
export interface GoStepRequest {
    model: string;
    /** Teto de tokens de entrada e de saída da chamada. */
    inputTokens: number;
    outputTokens: number;
    /** Gasto recente que o medidor ainda pode não mostrar; entra na conta. */
    recentUsd?: number;
    /** Confere só esta chave; sem ela, a primeira em uso que tiver espaço. */
    apiKeyId?: string | null;
    /** Credencial da conferência anterior: com o segredo trocado, mesmo no mesmo `apiKeyId`, a chamada é negada. */
    credential?: string | null;
    signal?: AbortSignal;
}
/** `credential` identifica o segredo conferido, sem revelá-lo: passe os dois a `prepareModel`, para a chamada usar a mesma conta. */
export type GoStepRoom = {
    state: "ok";
    apiKeyId: string;
    credential: string;
} | {
    state: "balance-on" | "no-room" | "changed" | "unknown";
    keyName: string | null;
};
export declare function checkOpencodeGoStep(request: GoStepRequest): Promise<GoStepRoom>;
