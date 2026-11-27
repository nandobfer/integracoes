/**
 * Esforços de raciocínio que a opção `reasoning` da AI SDK aceita (módulo PURO). Os provedores por gateway
 * (OpenCode Go, Command Code) informam no catálogo quais cada modelo usa.
 */
export const AI_SDK_REASONING_LEVELS = ["none", "minimal", "low", "medium", "high", "xhigh", "max"];
export function isAiSdkReasoningLevel(value) {
    return AI_SDK_REASONING_LEVELS.includes(value);
}
