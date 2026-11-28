import { type IntegrationRoute, type IntegrationRouteContext, type IntegrationServerAdapter } from "../../server/adapter";
import { type IntegrationTester } from "../../server/tester";
import { type PerfixCatalogDto, type PerfixGroupOptionDto, type PerfixOverviewDto, type PerfixRoleDto, type PerfixScopeDto, type PerfixSignupSettingsDto, type PerfixSignupSettingsInput, type PerfixUpdateCheck, type PerfixVersionDto } from "./index";
/**
 * Servidor da integração Perfix. O app injeta o que é dele — o catálogo (`permissionCount`), os escopos, os perfis
 * (globais e de cada grupo), os grupos que quem pede alcança e o perfil padrão dos novos usuários (com as regras dele)
 * — e o módulo monta a visão geral, a versão (GitHub, cache de 1 h), o teste e as rotas `perfix/...`. Só leitura,
 * exceto o perfil padrão.
 */
export declare const PERFIX_UPDATE_CACHE_MS: number;
/** Contexto da requisição entregue às injeções (o app lê a própria sessão a partir dele, se quiser). */
export type PerfixRequestContext = Pick<IntegrationRouteContext, "request" | "actor">;
export interface PerfixServerOptions {
    /** Quantas permissões o catálogo do app tem. */
    permissionCount(): number | Promise<number>;
    scopes(): PerfixScopeDto[] | Promise<PerfixScopeDto[]>;
    /** Perfis globais, na ordem da hierarquia (topo primeiro). */
    roles(): Promise<PerfixRoleDto[]>;
    /**
     * Grupos com perfis próprios (no app, as empresas) que quem pede alcança. Chamada só pela rota `perfix/visao-geral`,
     * com o contexto da requisição; o teste de conexão (que roda também no agendador, sem requisição) não a chama.
     */
    groups(context?: PerfixRequestContext): Promise<PerfixGroupOptionDto[]>;
    /** Perfis de um grupo; fora do alcance ou inexistente lança o 404 genérico do app (`DomainError`). */
    groupRoles(groupId: string, context: PerfixRequestContext): Promise<PerfixRoleDto[]>;
    /** Perfil padrão dos novos usuários: leitura e troca (a troca valida e audita no app; conflito de versão = 409). */
    signupSettings: {
        read(): Promise<PerfixSignupSettingsDto>;
        update(input: PerfixSignupSettingsInput, context: PerfixRequestContext): Promise<{
            defaultRoleId: string | null;
            version: number;
        }>;
    };
    /** O perfil é o administrador (acesso total)? Padrão: ativo e com acesso total. */
    isAdministrator?(role: PerfixRoleDto): boolean;
    /** Repositório no GitHub (`dono/nome`, padrão `nandobfer/Perfix`). */
    repository?: string;
    /** Nome do pacote instalado (padrão `@nandobfer/perfix`). */
    packageName?: string;
    /** Raiz do app (onde está o `package.json`; padrão: o diretório atual). */
    root?: string;
    /** Identidade (`User-Agent`) nas consultas ao GitHub. */
    userAgent?: string;
    fetcher?: typeof fetch;
}
/** Limpa o cache da verificação (testes). */
export declare function resetPerfixUpdateCache(): void;
/** Commit fixado no `package.json` do app e `version` do pacote instalado. */
export declare function readInstalledPerfix(root?: string, packageName?: string): Promise<Pick<PerfixVersionDto, "pinnedRef" | "packageVersion">>;
/** Consulta a última tag e quantos commits a `main` tem à frente do commit fixado (cache de 1 h por processo). */
export declare function checkPerfixUpdate(ref: string, input?: {
    fetcher?: typeof fetch;
    now?: number;
    repository?: string;
    userAgent?: string;
}): Promise<PerfixUpdateCheck>;
/** Versão em uso e a verificação de versão nova. */
export declare function getPerfixVersion(): Promise<PerfixVersionDto>;
/** Catálogo, escopos e perfis globais, sem os grupos: não depende de sessão nem de requisição. */
export declare function getPerfixCatalog(): Promise<PerfixCatalogDto>;
/** Visão geral: o catálogo e os grupos que quem pede alcança. */
export declare function getPerfixOverview(context?: PerfixRequestContext): Promise<PerfixOverviewDto>;
/** O administrador (acesso total) existe e está ativo? */
export declare function hasActiveAdministrator(roles: readonly PerfixRoleDto[]): boolean;
/**
 * Teste (botão e agendador, sem requisição: não lê os grupos): catálogo carregado, perfis acessíveis, administrador ativo, perfil padrão válido (aviso quando não estiver:
 * o cadastro fica fechado) e GitHub acessível para verificar versão nova (aviso quando não estiver).
 */
export declare const testPerfix: IntegrationTester;
/** Rotas da integração (a central confere `view` nas leituras e `edit` na troca do perfil padrão). */
export declare const PERFIX_ROUTES: readonly IntegrationRoute[];
/** Registra as injeções do app e devolve o adaptador (teste + rotas). */
export declare function perfixServer(extension: Omit<IntegrationServerAdapter, "id" | "kind"> & PerfixServerOptions): IntegrationServerAdapter;
