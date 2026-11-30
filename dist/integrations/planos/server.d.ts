import type { ZodType } from "zod";
import { type IntegrationRoute, type IntegrationServerAdapter } from "../../server/adapter";
import type { IntegrationTester } from "../../server/tester";
import { type ModuleFallbackLogger } from "../shared/module-log";
import { type PlanBase, type PlansSettingsDto } from "./index";
/**
 * Servidor dos Planos: leitura da lista (com os campos extras do app), gravação da lista inteira com versão otimista
 * (409 `VERSION_CONFLICT` quando outra pessoa salvou antes), auditoria antes/depois, aviso em tempo real e a lista
 * pública (só os ativos, na ordem), que NUNCA lança. O app injeta o armazenamento — onde ficam a conversão do formato
 * antigo e o que mais precisar ser conciliado na gravação — e o que acontece depois de salvar.
 */
/** Estado normalizado dos planos: a lista, a versão e os campos extras do app (já com os padrões). */
export interface PlansState<P extends PlanBase = PlanBase> {
    planos: P[];
    version: number;
    extras: Record<string, unknown>;
}
export interface PlansStore<P extends PlanBase = PlanBase> {
    /** Estado atual (sem documento: lista vazia, versão 0 e os extras padrão). */
    read(): Promise<PlansState<P>>;
    /**
     * Grava a lista inteira se a versão gravada ainda é `version` (incrementando-a). `applied: false` = outra pessoa
     * salvou antes (409). `before` é o estado relido na gravação, normalizado. Extras `undefined` mantêm o gravado.
     */
    write(next: {
        planos: P[];
        extras: Record<string, unknown>;
        version: number;
    }, actorId: string): Promise<{
        applied: boolean;
        before: PlansState<P>;
    }>;
}
export interface PlanosServerTexts {
    /** Teste: o plano padrão (ex.: "Plano padrão: Pro"). */
    defaultPlan?(nome: string): string;
    /** Teste: sem plano padrão. */
    noDefaultPlan?: string;
}
export interface PlanosServerOptions<P extends PlanBase = PlanBase> {
    store: PlansStore<P>;
    /** Schema da gravação (`plansUpdateSchemaFor({ plan, extras })`), o mesmo da tela. */
    updateSchema: ZodType;
    /** Depois de salvar (ex.: aplicar a troca do plano padrão). Falha só vai para o log: a gravação já valeu. */
    onChanged?(before: P[], after: P[], actorId: string): Promise<void> | void;
    /** O que a página pública mostra de cada plano (padrão: sem `ativo` e `padrao`). */
    toPublic?(plan: P): unknown;
    /** Auditoria (padrão: entidade `Planos`, id `global`). */
    auditEntity?: string;
    auditEntityId?: string;
    texts?: PlanosServerTexts;
    logger?: ModuleFallbackLogger;
}
/** Registra as opções do módulo (o adaptador `planosServer` também registra). A lista pública não precisa da central. */
export declare function configurePlanosServer<P extends PlanBase>(options: PlanosServerOptions<P>): void;
export declare function getPlansSettings<P extends PlanBase = PlanBase, E extends object = Record<string, unknown>>(): Promise<PlansSettingsDto<P, E>>;
/** Planos ativos, na ordem salva, para a página pública. Nunca lança: banco fora do ar = seção Planos oculta. */
export declare function getPublicPlans<T = unknown>(): Promise<T[]>;
/** Troca a lista inteira e os extras. Versão otimista: 409 quando outra pessoa salvou antes. Publica só quando gravou. */
export declare function updatePlans<P extends PlanBase = PlanBase>(input: {
    planos: P[];
    version: number;
} & Record<string, unknown>, actorId: string): Promise<PlansSettingsDto<P>>;
export declare const testPlanos: IntegrationTester;
/** Rotas da integração (`/api/integrations/planos/settings`). Ver exige `view`; salvar, `edit`. */
export declare function planosRoutes(): IntegrationRoute[];
export declare function planosServer<P extends PlanBase>(extension: Omit<IntegrationServerAdapter, "id" | "kind"> & PlanosServerOptions<P>): IntegrationServerAdapter;
