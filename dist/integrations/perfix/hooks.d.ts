import type { PerfixOverviewDto, PerfixRoleDto, PerfixSignupSettingsDto, PerfixSignupSettingsInput, PerfixVersionDto } from "./index";
/** Leituras da integração Perfix (rotas `perfix/...` da central) e a troca do perfil padrão. */
export declare const perfixKeys: {
    overview: readonly ["integrations", "perfix", "overview"];
    version: readonly ["integrations", "perfix", "version"];
    settings: readonly ["integrations", "perfix", "settings"];
    groupRoles: (groupId: string) => readonly ["integrations", "perfix", "company-roles", string];
};
export declare function usePerfixOverview(): import("@tanstack/react-query").UseQueryResult<PerfixOverviewDto, Error>;
export declare function usePerfixVersion(): import("@tanstack/react-query").UseQueryResult<PerfixVersionDto, Error>;
export declare function usePerfixGroupRoles(groupId: string | null): import("@tanstack/react-query").UseQueryResult<PerfixRoleDto[], Error>;
export declare function useSignupSettings(): import("@tanstack/react-query").UseQueryResult<PerfixSignupSettingsDto, Error>;
export declare function useSaveSignupSettings(): import("@tanstack/react-query").UseMutationResult<{
    defaultRoleId: string | null;
    version: number;
}, Error, PerfixSignupSettingsInput, unknown>;
