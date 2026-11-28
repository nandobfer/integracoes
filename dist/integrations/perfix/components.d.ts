import { type PerfixGroupOptionDto, type PerfixOverviewDto, type PerfixRoleDto, type PerfixScopeDto } from "./index";
/** Textos e atalhos do app nos cards do Perfix (os grupos com perfis próprios, no app, são as empresas). */
export interface PerfixTexts {
    /** Onde gerenciar os perfis globais (atalho do card "Perfis globais"); sem ele, sem atalho. */
    globalRolesHref?: string;
    groupsTitle: string;
    groupsDescription: string;
    groupLabel: string;
    noGroupsTitle: string;
    noGroupsDescription: string;
    noGroupRolesTitle: string;
    noGroupRolesDescription: string;
    groupRolesError: string;
    /** Atalho para gerenciar os perfis do grupo; sem ele, sem atalho. */
    groupRolesLink?: (group: PerfixGroupOptionDto) => {
        href: string;
        label: string;
    };
    signupDescription: string;
    signupHelper: string;
}
export declare const DEFAULT_PERFIX_TEXTS: PerfixTexts;
/** "Versão em uso": commit fixado, versão do pacote e a verificação de versão nova (GitHub, cache de 1 h). */
export declare function PerfixVersionCard(): import("react").JSX.Element;
/** Escopos de dados definidos pelo app, com a dependência entre eles. */
export declare function PerfixScopesCard({ scopes }: {
    scopes: readonly PerfixScopeDto[];
}): import("react").JSX.Element;
/** Perfis na ordem da hierarquia (topo primeiro), só leitura: posição, nome, acesso e escopos restringidos. */
export declare function PerfixRoleList({ roles, scopes }: {
    roles: readonly PerfixRoleDto[];
    scopes: readonly PerfixScopeDto[];
}): import("react").JSX.Element;
/** Aba "Perfis": os globais na ordem da hierarquia e os de cada grupo, só leitura, com atalhos para editar. */
export declare function PerfixRolesOverview({ overview, texts }: {
    overview: PerfixOverviewDto;
    texts?: PerfixTexts;
}): import("react").JSX.Element;
/** Valor do seletor para "sem perfil padrão" (o Radix não aceita `value=""`). */
export declare const NO_DEFAULT_ROLE = "__sem_perfil__";
/** "Cadastro de novos usuários": o perfil padrão de quem se cadastra sozinho (sem perfil = cadastro fechado). */
export declare function SignupSettingsCard({ readOnly, texts }: {
    readOnly?: boolean;
    texts?: PerfixTexts;
}): import("react").JSX.Element;
