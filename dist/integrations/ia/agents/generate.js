import { z } from "zod";
import { DomainError } from "../../../server/services.js";
/** Texto inteiro do agente pela corrente de modelos (`502 AI_FAILED` quando nenhum modelo respondeu). */
export async function runAgentText(input) {
    const { streamAi } = await import("../ai/stream.js");
    const { modelChainOf, runModelChain } = await import("./index.js");
    const settings = input.settings;
    if (!settings.provider || !settings.model)
        throw new DomainError(409, "Escolha o provedor e o modelo do agente em Integrações › Agentes.", "AI_NOT_CONFIGURED");
    const chain = modelChainOf({ model: settings.model, variant: settings.variant }, settings.fallbacks);
    const run = await runModelChain(chain, async (choice) => {
        let text = "";
        let error = null;
        for await (const event of streamAi({
            provider: settings.provider,
            model: choice.model,
            variant: choice.variant ?? null,
            agent: settings.agent,
            temperature: settings.temperature,
            maxOutputTokens: settings.maxOutputTokens,
            instructions: input.instructions,
            prompt: input.prompt,
            files: input.files ?? [],
            signal: input.signal,
            title: input.title,
            consumption: { origin: input.agentKey, subject: input.subject },
        })) {
            if (event.type === "delta")
                text += event.text;
            else if (event.type === "error")
                error = event.message;
        }
        return { text, error };
    }, { signal: input.signal, shouldFallback: (result) => Boolean(result.error), reason: (result) => result.error });
    if (run.result.error)
        throw new DomainError(502, `A IA não respondeu: ${run.result.error}`, "AI_FAILED");
    return run.result.text;
}
function outerObject(body) {
    const start = body.indexOf("{");
    const end = body.lastIndexOf("}");
    if (start < 0 || end <= start)
        return undefined;
    try {
        return JSON.parse(body.slice(start, end + 1));
    }
    catch {
        return undefined;
    }
}
/**
 * Objeto JSON da resposta (aceita cercas de código e texto em volta). Tenta primeiro o objeto mais externo do texto
 * inteiro (um texto em Markdown dentro do JSON pode ter cercas de código próprias) e depois o conteúdo da primeira cerca.
 */
export function parseJsonAnswer(text) {
    const whole = outerObject(text);
    if (whole !== undefined)
        return whole;
    const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text);
    const inFence = fenced ? outerObject(fenced[1]) : undefined;
    if (inFence !== undefined)
        return inFence;
    throw new DomainError(502, "A IA não devolveu uma resposta no formato esperado. Tente de novo.", "AI_INVALID_ANSWER");
}
/** JSON Schema de um schema Zod para o formato da resposta nas instruções (vazio se não converter). */
export function jsonSchemaOf(schema, io = "output") {
    try {
        return z.toJSONSchema(schema, { unrepresentable: "any", io });
    }
    catch {
        return {};
    }
}
