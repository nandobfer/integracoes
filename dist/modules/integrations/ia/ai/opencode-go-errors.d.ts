/** Modelo gratuito do Go (`*-free`): o Go pode bloqueá-lo fora do OpenCode. */
declare function isOpencodeGoFreeModelId(modelId: string | null | undefined): boolean;
/** Mensagens acionáveis (pt-BR, sem a chave) para os status HTTP do gateway do OpenCode Go (módulo PURO). */
declare function opencodeGoStatusMessage(status: number, modelId?: string | null): string | null;

export { isOpencodeGoFreeModelId, opencodeGoStatusMessage };
