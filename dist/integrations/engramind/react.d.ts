import { type IntegrationClientAdapter, type IntegrationEditorFormProps } from "../../react/adapter";
import { type BootstrapDto, type EngramindConnectionDto } from "./index";
/** Textos e opções do app nas abas do Engramind. */
export interface EngramindClientOptions {
    /** Slug do app no Engramind e o nome exibido no universo. */
    app: string;
    appName: string;
    /** Prefixo do armazenamento local do universo (posições, filtros). */
    storagePrefix?: string;
    /** Descrição do card da configuração automática (o que ela cria). */
    bootstrapDescription?: string;
    /** Rótulo do token do agente principal no card de estado. */
    primaryAgentTokenLabel?: string;
    /** Quem grava as pendências (descrição do card). */
    pendingDescription?: string;
    /** Como o app lê o contexto (descrição do card de estado). */
    healthDescription?: string;
}
export declare const engramindKeys: {
    connection: readonly ["engramind", "connection"];
    labels: readonly ["integrations", "engramind", "app-universe-labels"];
};
/** Estado da integração (configuração automática, saúde do contexto e pendências), ao vivo pelo tempo real. */
export declare function useEngramindConnection(): import("@tanstack/react-query").UseQueryResult<EngramindConnectionDto, Error>;
export declare function useRunBootstrap(): import("@tanstack/react-query").UseMutationResult<BootstrapDto, Error, void, unknown>;
export declare function useFlushPendingWrites(): import("@tanstack/react-query").UseMutationResult<{
    delivered: number;
    failed: number;
    remaining: number;
}, Error, void, unknown>;
export declare function useDiscardPendingWrite(): import("@tanstack/react-query").UseMutationResult<void, Error, string, unknown>;
/** Configuração automática: app, agentes, canais, assinaturas, tokens dos agentes e webhook (idempotente). */
export declare function BootstrapCard({ state, readOnly, description }: {
    state: EngramindConnectionDto;
    readOnly: boolean;
    description: string;
}): import("react").JSX.Element;
/** Estado do contexto das memórias (último OK, indisponível desde), do token do agente e do webhook. */
export declare function HealthCard({ state, primaryAgentTokenLabel, description }: {
    state: EngramindConnectionDto;
    primaryAgentTokenLabel: string;
    description: string;
}): import("react").JSX.Element;
/** Fila das memórias que o Engramind não aceitou (fora do ar): total, falhas, entregar agora e descartar. */
export declare function PendingWritesCard({ state, readOnly, description }: {
    state: EngramindConnectionDto;
    readOnly: boolean;
    description: string;
}): import("react").JSX.Element;
/** Aba "Rede de memórias": configuração automática, estado do contexto e pendências (ao vivo). */
export declare function EngramindStatusPanel({ readOnly, options }: {
    readOnly: boolean;
    options: EngramindClientOptions;
}): import("react").JSX.Element;
/**
 * Aba "Memórias": a rede de memórias do app inteiro (agentes × canais), só leitura, com os nomes legíveis dos canais;
 * um canal abre em `.../memorias/canais/<slug>`. Sem o token do app, o aviso de "não configurado"; sem a permissão, o
 * motivo (nunca uma lista parcial); token recusado ou serviço fora, o erro com "Tentar novamente".
 */
export declare function EngramindMemoriesTab({ configured, options }: {
    configured: boolean;
    options: EngramindClientOptions;
}): import("react").JSX.Element;
/**
 * Página da integração em abas: Geral (URL base, URL pública e token do app), Rede de memórias (configuração
 * automática, estado do contexto e pendências) e Memórias (a rede do app inteiro, só leitura). Trocar de aba com
 * alterações não salvas pede descarte.
 */
export declare function EngramindEditorForm(props: IntegrationEditorFormProps & {
    options: EngramindClientOptions;
}): import("react").JSX.Element;
/** Adaptador de cliente: o editor em abas, com os textos do app. */
export declare function engramindClient(options: EngramindClientOptions): IntegrationClientAdapter;
