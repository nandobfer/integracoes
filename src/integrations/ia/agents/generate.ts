import { z } from "zod"
import { DomainError } from "../../../server/services"
import type { AiAgentSettings } from "./index"

/**
 * Geração de texto de um agente (SOMENTE servidor): roda a corrente de modelos da configuração do agente (principal +
 * reservas) pelo `streamAi` do core e devolve o texto inteiro, com o consumo registrado na origem do agente. Usada
 * pelos agentes que respondem em JSON (landing e termos); `parseJsonAnswer` lê a resposta.
 */

export interface AgentTextFile {
    data: Uint8Array
    mediaType: string
    filename: string
}

export interface AgentTextInput {
    /** Origem do consumo (`feature` gravado, ex.: a chave da configuração do agente). */
    agentKey: string
    settings: Pick<AiAgentSettings, "provider" | "model" | "variant" | "agent" | "temperature" | "maxOutputTokens" | "fallbacks">
    instructions: string
    prompt: string
    files?: AgentTextFile[]
    signal: AbortSignal
    /** Assunto do consumo e título da sessão no provedor. */
    subject: string
    title: string
}

/** Texto inteiro do agente pela corrente de modelos (`502 AI_FAILED` quando nenhum modelo respondeu). */
export async function runAgentText(input: AgentTextInput): Promise<string> {
    const { streamAi } = await import("../ai/stream")
    const { modelChainOf, runModelChain } = await import("./index")
    const settings = input.settings
    if (!settings.provider || !settings.model) throw new DomainError(409, "Escolha o provedor e o modelo do agente em Integrações › Agentes.", "AI_NOT_CONFIGURED")
    const chain = modelChainOf({ model: settings.model, variant: settings.variant }, settings.fallbacks)
    const run = await runModelChain(
        chain,
        async (choice) => {
            let text = ""
            let error: string | null = null
            for await (const event of streamAi({
                provider: settings.provider as never,
                model: choice.model!,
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
                if (event.type === "delta") text += event.text
                else if (event.type === "error") error = event.message
            }
            return { text, error }
        },
        { signal: input.signal, shouldFallback: (result) => Boolean(result.error), reason: (result) => result.error },
    )
    if (run.result.error) throw new DomainError(502, `A IA não respondeu: ${run.result.error}`, "AI_FAILED")
    return run.result.text
}

function outerObject(body: string): unknown {
    const start = body.indexOf("{")
    const end = body.lastIndexOf("}")
    if (start < 0 || end <= start) return undefined
    try {
        return JSON.parse(body.slice(start, end + 1))
    } catch {
        return undefined
    }
}

/**
 * Objeto JSON da resposta (aceita cercas de código e texto em volta). Tenta primeiro o objeto mais externo do texto
 * inteiro (um texto em Markdown dentro do JSON pode ter cercas de código próprias) e depois o conteúdo da primeira cerca.
 */
export function parseJsonAnswer(text: string): unknown {
    const whole = outerObject(text)
    if (whole !== undefined) return whole
    const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text)
    const inFence = fenced ? outerObject(fenced[1]!) : undefined
    if (inFence !== undefined) return inFence
    throw new DomainError(502, "A IA não devolveu uma resposta no formato esperado. Tente de novo.", "AI_INVALID_ANSWER")
}

/** JSON Schema de um schema Zod para o formato da resposta nas instruções (vazio se não converter). */
export function jsonSchemaOf(schema: unknown, io: "input" | "output" = "output"): unknown {
    try {
        return z.toJSONSchema(schema as z.ZodType, { unrepresentable: "any", io })
    } catch {
        return {}
    }
}
