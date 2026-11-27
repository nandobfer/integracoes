// src/integrations/ia/ai/reasoning-levels.ts
var AI_SDK_REASONING_LEVELS = ["none", "minimal", "low", "medium", "high", "xhigh", "max"];
function isAiSdkReasoningLevel(value) {
  return AI_SDK_REASONING_LEVELS.includes(value);
}

export { AI_SDK_REASONING_LEVELS, isAiSdkReasoningLevel };
