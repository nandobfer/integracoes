import { z } from "zod";
import type { LandingBlock, LandingDocument, LandingKitModel } from "../document/definition";
import type { LandingAiAgentSettings } from "../editor-contract";
/**
 * Geração dos agentes da Landing Page (SOMENTE servidor): monta as instruções e o contexto, roda a corrente de modelos
 * da configuração do agente (principal + reservas) pelo core de IA da biblioteca e lê a resposta em JSON. O consumo
 * fica registrado na origem do agente. Testes injetam `generate`.
 */
export interface LandingAiFile {
    nome: string;
    tipo: string;
    /** Imagens e PDF vão como partes da mensagem; texto vai no próprio pedido. */
    data: Uint8Array;
}
export interface LandingAiGenerateInput {
    agentKey: string;
    settings: LandingAiAgentSettings;
    instructions: string;
    prompt: string;
    files: LandingAiFile[];
    signal: AbortSignal;
    subject: string;
}
export type LandingAiGenerate = (input: LandingAiGenerateInput) => Promise<string>;
/** Recusa ANTES de gerar o que o modelo não lê (imagem ou PDF). */
export declare function assertModelReadsFiles(settings: LandingAiAgentSettings, files: readonly Pick<LandingAiFile, "tipo">[], signal: AbortSignal): Promise<void>;
/** Geração padrão: corrente de modelos + `streamAi` (texto inteiro), com o consumo registrado. */
export declare const defaultLandingAiGenerate: LandingAiGenerate;
/** Primeiro objeto JSON da resposta (aceita cercas de código e texto em volta). */
export declare function parseJsonAnswer(text: string): unknown;
export declare function jsonSchemaOf(schema: unknown): unknown;
/** Resumo da página: seções e blocos com o texto principal (para o agente entender o todo sem o documento inteiro). */
export declare function pageSummary(model: LandingKitModel, doc: LandingDocument): unknown;
export declare function tokensContext(model: LandingKitModel): unknown;
export declare function blockDesignerInstructions(extra: string, appContext: string | null): string;
export declare function pageDesignerInstructions(extra: string, appContext: string | null): string;
export declare function blockDesignerPrompt(input: {
    model: LandingKitModel;
    doc: LandingDocument;
    block: LandingBlock;
    pedido: string;
    textFiles: {
        nome: string;
        texto: string;
    }[];
}): string;
/** Rodada de correção do Designer de bloco: o pedido original, a resposta recusada e o motivo da recusa. */
export declare function blockDesignerRepairPrompt(prompt: string, answer: string, reason: string): string;
export declare function pageDesignerPrompt(input: {
    model: LandingKitModel;
    doc: LandingDocument;
    current: LandingDocument;
    pedido: string;
    conversa: {
        papel: string;
        texto: string;
    }[];
    textFiles: {
        nome: string;
        texto: string;
    }[];
}): string;
export declare const blockAnswerSchema: z.ZodUnion<readonly [z.ZodObject<{
    bloco: z.ZodRecord<z.ZodString, z.ZodUnknown>;
}, z.core.$strip>, z.ZodObject<{
    recusa: z.ZodString;
    alternativa: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>]>;
export declare const pageAnswerSchema: z.ZodObject<{
    resposta: z.ZodString;
    alterar: z.ZodArray<z.ZodObject<{
        blocoId: z.ZodString;
        instrucao: z.ZodString;
    }, z.core.$strip>>;
    criar: z.ZodArray<z.ZodObject<{
        secaoId: z.ZodString;
        indice: z.ZodNumber;
        tipo: z.ZodString;
        instrucao: z.ZodString;
    }, z.core.$strip>>;
    remover: z.ZodArray<z.ZodString>;
    movimento: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        pagina: z.ZodOptional<z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
        secoes: z.ZodOptional<z.ZodArray<z.ZodObject<{
            secaoId: z.ZodString;
            movimento: z.ZodRecord<z.ZodString, z.ZodUnknown>;
        }, z.core.$strip>>>;
    }, z.core.$strip>>>;
}, z.core.$strip>;
