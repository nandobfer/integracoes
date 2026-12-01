import { z } from "zod";
import type { IntegrationsActor } from "../../server/runtime";
/**
 * Ferramentas dos Termos e privacidade para clientes MCP (SOMENTE servidor, sem transporte; MON-13). Decisão do dono
 * (01/12/2026): o MCP NÃO conversa com o Redator de termos da tela. A IA externa recebe o guia da entrevista (as mesmas
 * instruções, temas e contratos do agente), entrevista a pessoa na própria conversa e propõe; publicar pede aprovação
 * humana (`destructiveHint`) e só vale sem pendências. Nenhuma ferramenta cria acesso nem muda a configuração do agente.
 */
export interface TermosAbilities {
    ver: boolean;
    propor: boolean;
    publicar: boolean;
}
export type TermosAbility = keyof TermosAbilities;
export declare const TERMOS_ABILITY_MESSAGES: Record<TermosAbility, string>;
export interface TermosMcpContext {
    actor: IntegrationsActor;
    abilities: TermosAbilities;
}
export interface TermosMcpAnnotations {
    readOnlyHint?: boolean;
    destructiveHint?: boolean;
    idempotentHint?: boolean;
    openWorldHint?: boolean;
}
export interface TermosMcpTool {
    name: string;
    title: string;
    description: string;
    ability: TermosAbility;
    annotations: TermosMcpAnnotations;
    input: z.ZodType;
    run(input: unknown, ctx: TermosMcpContext): Promise<unknown>;
}
export interface TermosMcpToolDescriptor {
    name: string;
    title: string;
    description: string;
    inputSchema: Record<string, unknown>;
    annotations: TermosMcpAnnotations & {
        title: string;
    };
}
export declare const TERMOS_MCP_TOOLS: readonly TermosMcpTool[];
/** A capacidade vale para esta credencial? Publicar exige também propor (a proposta é da própria credencial). */
export declare function termosAbilityAllowed(abilities: TermosAbilities, ability: TermosAbility): boolean;
export declare function termosMcpToolsFor(abilities: TermosAbilities): TermosMcpTool[];
/** Descritores para `tools/list` (JSON Schema da ENTRADA, conversão explícita, e anotações). */
export declare function termosMcpToolList(abilities: TermosAbilities): TermosMcpToolDescriptor[];
/** Executa: confere a capacidade DE NOVO (404/403), valida a entrada (400) e chama a mesma função da tela. */
export declare function runTermosMcpTool(name: string, input: unknown, ctx: TermosMcpContext): Promise<unknown>;
