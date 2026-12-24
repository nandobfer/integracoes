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
    signal?: AbortSignal;
}
export type GoStepRoom = {
    state: "ok";
    apiKeyId: string;
} | {
    state: "balance-on" | "no-room" | "unknown";
    keyName: string | null;
};
export declare function checkOpencodeGoStep(request: GoStepRequest): Promise<GoStepRoom>;
