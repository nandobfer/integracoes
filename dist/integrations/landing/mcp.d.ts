import { z } from "zod";
import type { IntegrationsActor } from "../../server/runtime";
import type { LandingKitModel } from "./document/definition";
import { type LandingAbilities } from "./editor-contract";
import { type LandingEditorDeps } from "./server";
/**
 * Ferramentas do editor da Landing Page para clientes MCP (SOMENTE servidor, sem transporte): as mesmas funções da tela
 * e dos agentes de IA (rascunho por operações, travas, publicação do rascunho gravado, Designer de bloco e Designer da
 * página). O app monta o servidor MCP, autentica e passa quem age (`actor`), o que pode (`abilities`) e a sessão das
 * travas (`clientId`). Nenhuma ferramenta cria acesso (token, conexão, perfil) nem muda a configuração dos agentes.
 */
export type LandingAbility = keyof LandingAbilities;
export interface LandingMcpContext {
    actor: IntegrationsActor;
    abilities: LandingAbilities;
    /** Sessão das travas do cliente MCP (`LANDING_CLIENT_ID_PATTERN`). */
    clientId: string;
}
export interface LandingMcpAnnotations {
    readOnlyHint?: boolean;
    destructiveHint?: boolean;
    idempotentHint?: boolean;
    openWorldHint?: boolean;
}
export interface LandingMcpTool {
    name: string;
    title: string;
    description: string;
    ability: LandingAbility;
    annotations: LandingMcpAnnotations;
    input: z.ZodType;
    run(input: unknown, ctx: LandingMcpContext & {
        deps: LandingEditorDeps;
    }): Promise<unknown>;
}
export interface LandingMcpToolDescriptor {
    name: string;
    title: string;
    description: string;
    inputSchema: Record<string, unknown>;
    annotations: LandingMcpAnnotations & {
        title: string;
    };
}
/** Prazo em que o servidor mantém as travas de uma proposta pedida pelo MCP sem nova interação. */
export declare const LANDING_MCP_KEEPALIVE_MS: number;
/** Espera máxima de `landing_ver_proposta`. */
export declare const LANDING_MCP_MAX_WAIT_SECONDS = 25;
/** O kit do editor explicado para um agente: seções, blocos (com o schema do conteúdo), tokens, limites e operações. */
export declare function landingEditorGuide(model: LandingKitModel): Record<string, unknown>;
export declare const LANDING_MCP_TOOLS: readonly LandingMcpTool[];
/** A capacidade vale para esta credencial? Usar IA exige também editar (a proposta entra no rascunho). */
export declare function landingAbilityAllowed(abilities: LandingAbilities, ability: LandingAbility): boolean;
/** Ferramentas liberadas para as capacidades (o que `tools/list` mostra). */
export declare function landingMcpToolsFor(abilities: LandingAbilities): LandingMcpTool[];
/** Descritores para `tools/list` (JSON Schema da entrada e anotações). */
export declare function landingMcpToolList(abilities: LandingAbilities): LandingMcpToolDescriptor[];
/**
 * Executa uma ferramenta: confere a capacidade DE NOVO (404 ferramenta desconhecida, 403 sem a capacidade), valida a
 * entrada (400) e chama a mesma função do editor. Erros de regra saem como `DomainError` com a mensagem em pt-BR.
 */
export declare function runLandingMcpTool(name: string, input: unknown, ctx: LandingMcpContext): Promise<unknown>;
