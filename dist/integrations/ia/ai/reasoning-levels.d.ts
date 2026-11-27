/**
 * Esforços de raciocínio que a opção `reasoning` da AI SDK aceita (módulo PURO). Os provedores por gateway
 * (OpenCode Go, Command Code) informam no catálogo quais cada modelo usa.
 */
export declare const AI_SDK_REASONING_LEVELS: readonly ["none", "minimal", "low", "medium", "high", "xhigh", "max"];
export type AiSdkReasoningLevel = (typeof AI_SDK_REASONING_LEVELS)[number];
export declare function isAiSdkReasoningLevel(value: string): value is AiSdkReasoningLevel;
