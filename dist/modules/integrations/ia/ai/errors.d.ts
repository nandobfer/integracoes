/** Falha acionável de um provedor de IA (mensagem em pt-BR, segura para a tela). */
declare class AiProviderError extends Error {
    constructor(message: string);
}

export { AiProviderError };
