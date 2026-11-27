/**
 * Esforços de raciocínio que a opção `reasoning` da AI SDK aceita (módulo PURO). Os provedores por gateway
 * (OpenCode Go, Command Code) informam no catálogo quais cada modelo usa.
 */
declare const AI_SDK_REASONING_LEVELS: readonly ["none", "minimal", "low", "medium", "high", "xhigh", "max"];
type AiSdkReasoningLevel = (typeof AI_SDK_REASONING_LEVELS)[number];
declare function isAiSdkReasoningLevel(value: string): value is AiSdkReasoningLevel;

export { AI_SDK_REASONING_LEVELS, type AiSdkReasoningLevel, isAiSdkReasoningLevel };
