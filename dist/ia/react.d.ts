import { a as IntegrationEditorFormProps, b as IntegrationId, c as IntegrationListItemDto, d as IntegrationClientPage, I as IntegrationClientAdapter } from '../adapter-8WtV10Bi.js';
import * as react from 'react';
import { ComponentType, ReactNode, ReactElement } from 'react';
import { LucideIcon } from 'lucide-react';
import { T as TabAliases } from '../useIntegrationTab-BVz2HFTJ.js';
import { z } from 'zod';
import { FieldValues, UseFormReturn } from 'react-hook-form';
import * as _tanstack_react_query from '@tanstack/react-query';

/** Props das abas extras do hub (ex.: as abas de agentes do app). */
interface AiHubTabProps {
    /** Avisa o hub de que a aba tem alterações não salvas (trocar de aba pede descarte). */
    onDirtyChange: (dirty: boolean) => void;
}
/** Aba extra do hub "Inteligência Artificial", declarada pelo app (ex.: uma aba por agente próprio). */
interface AiHubTab {
    id: string;
    label: string;
    icon: LucideIcon;
    component: ComponentType<AiHubTabProps>;
}
declare const AI_PROVIDERS_TAB_ID = "provedores";
interface AiHubOptions {
    tabs?: readonly AiHubTab[];
    /** Links antigos de abas (`?aba=`) que abrem outra aba (com `?secao=` opcional). */
    aliases?: TabAliases<string>;
    /** Efeitos do app enquanto o hub está aberto (ex.: tempo real das próprias abas). */
    useHubEffects?: () => void;
}
/**
 * Página "Inteligência Artificial": aba Provedores (lista dos provedores, provedores customizados e
 * as opções gerais do hub) e as abas extras do app. Links antigos de abas abrem a atual (`aliases`).
 * Trocar de aba com alterações pede descarte.
 */
declare function AiEditorForm({ def, data, draft, setDraft, dirty, pending, onSave, onUndo, tabs, aliases, useHubEffects }: IntegrationEditorFormProps & AiHubOptions): react.JSX.Element;

/**
 * Provedores de IA (módulo PURO, usado pela tela e pelo servidor). Cada provedor é uma
 * integração-filha de "Inteligência Artificial" (`ai`) no catálogo de integrações.
 */

declare const AI_PROVIDER_IDS: readonly ["opencode", "gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code", "jev"];
/** Provedores fixos da biblioteca. */
type AiBuiltinProviderId = (typeof AI_PROVIDER_IDS)[number];
/** Provedor customizado (OpenAI compatible) criado pela tela: `custom-<slug>`. */
type AiCustomProviderId = `custom-${string}`;
type AiProviderId = AiBuiltinProviderId | AiCustomProviderId;
/** Modelo disponível num provedor. */
interface AiModelDto {
    /** Id usado na chamada (OpenCode: `provedor/modelo`; Gemini: `gemini-…`). */
    id: string;
    name: string;
    /** Variantes aceitas (OpenCode: `variants` do modelo; Gemini: níveis de thinking; Anthropic, OpenAI e DeepSeek: nível de raciocínio; OpenCode Go e Command Code: esforços do próprio modelo). */
    variants: string[];
    /** Grupo exibido na lista (OpenCode: provedor de origem). */
    group: string | null;
    contextWindow: number | null;
    /** Sem custo por token (ex.: modelos gratuitos do OpenCode Zen). */
    free: boolean;
    /** Tipos de entrada aceitos (OpenCode Go e Command Code: `text`, `image/png`, `application/pdf`...). */
    inputModalities?: string[];
}
/** Agente primário do servidor OpenCode. */
interface AiAgentDto {
    id: string;
    name: string;
    description: string | null;
}
/** Skill instalada no servidor OpenCode (o conteúdo fica no servidor; `empty` = conteúdo em branco). */
interface AiSkillDto {
    id: string;
    name: string;
    description: string | null;
    path: string;
    empty: boolean;
}
/** Situação de um provedor para escolha nas features. */
interface AiProviderStatusDto {
    id: AiProviderId;
    integrationId: IntegrationId;
    name: string;
    configured: boolean;
    /** Configurado e com o último teste verde ou amarelo. */
    connected: boolean;
}

/** Aba extra da página de um provedor, declarada pelo app (ex.: Controles e Contas do OpenCode no Opex). */
interface AiProviderExtraTab {
    id: string;
    label: string;
    icon: LucideIcon;
    component: ComponentType<{
        dirty: boolean;
    }>;
    /** Onde a aba entra: antes de Modelos ou antes de Consumo (padrão). */
    position?: "beforeModels" | "beforeUsage";
}
interface AiProviderPageOptions {
    /** Abas extras por provedor. */
    providerTabs?: Partial<Record<Exclude<AiProviderId, `custom-${string}`>, readonly AiProviderExtraTab[]>>;
}
/**
 * Página de um provedor de IA em abas: Configuração (campos, segredos, Chaves de API e ações),
 * Modelos (lista do provedor), as abas extras do app e Consumo (uso medido). O OpenCode tem o painel
 * por origem e o JEV o painel por feature; os provedores diretos mostram tokens (e o custo, quando o
 * provedor informa); OpenCode Go e Command Code mostram também a assinatura. Trocar de aba com
 * alterações pede descarte.
 */
declare function AiProviderEditorForm({ def, data, draft, setDraft, dirty, pending, onSave, onUndo, providerTabs }: IntegrationEditorFormProps & AiProviderPageOptions): react.JSX.Element;

/** Provedores de IA integrados (fixos e customizados): status, teste de conexão, acesso à página de cada um e "Adicionar provedor customizado". */
declare function AiProvidersTab(): react.JSX.Element;

interface AiCustomModel {
    id: string;
    label?: string;
    /** US$ por 1M de tokens de entrada (opcional). */
    inputUsdPerM?: number;
    /** US$ por 1M de tokens de saída (opcional). */
    outputUsdPerM?: number;
}
interface AiCustomProviderDto {
    slug: string;
    providerId: `custom-${string}`;
    integrationId: string;
    name: string;
    baseUrl: string;
    manualModels: AiCustomModel[];
    createdAt: string;
    updatedAt: string;
}

interface CustomProviderDialogProps {
    /** `null` = novo provedor; um provedor = editar nome, URL e modelos manuais. */
    target: AiCustomProviderDto | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}
/**
 * Adicionar ou editar um provedor customizado OpenAI compatible: nome, URL base (com `/v1` quando o
 * servidor usa) e modelos cadastrados à mão (para servidores sem `GET /models`), cada um com preço
 * opcional em US$ por 1M de tokens. Sem `<form>`: o diálogo é filho do formulário da página.
 */
declare function CustomProviderDialog({ target, open, onOpenChange }: CustomProviderDialogProps): react.JSX.Element;

/**
 * Cadastro de um provedor customizado na aba Configuração: URL base e modelos manuais, com Editar e
 * Excluir (pede confirmação; o histórico de consumo continua no painel).
 */
declare function CustomProviderCard({ providerId }: {
    providerId: AiCustomProviderId;
}): react.JSX.Element | null;

declare const aiKeyBillingSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    mode: z.ZodLiteral<"usage">;
}, z.core.$strip>, z.ZodObject<{
    mode: z.ZodLiteral<"subscription">;
    amount: z.ZodNumber;
    currency: z.ZodEnum<{
        USD: "USD";
        BRL: "BRL";
    }>;
    renewalDay: z.ZodNumber;
    iofPercent: z.ZodNullable<z.ZodNumber>;
}, z.core.$strip>, z.ZodObject<{
    mode: z.ZodLiteral<"credits">;
    faceValueUsd: z.ZodNumber;
    paidAmount: z.ZodNumber;
    paidCurrency: z.ZodEnum<{
        USD: "USD";
        BRL: "BRL";
    }>;
    startsAt: z.ZodNullable<z.ZodString>;
    expiresAt: z.ZodNullable<z.ZodString>;
    exhaustedAt: z.ZodNullable<z.ZodString>;
}, z.core.$strip>], "mode">;
type AiKeyBilling = z.infer<typeof aiKeyBillingSchema>;

/**
 * Chaves de API nomeadas dos provedores de IA (OPE-155) — módulo PURO (tela e API). Cada provedor por
 * API key tem várias chaves, **várias em uso** (rodízio, OPE-179) e **uma principal**; o segredo nunca
 * volta ao navegador (o DTO não o carrega).
 */
/** Provedores com chaveiro: todos os de API key (OpenCode Go desde a OPE-156); o OpenCode no host usa a senha do `opencode serve` e fica fora. */
declare const AI_API_KEY_PROVIDER_IDS: readonly ["gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code", "jev"];
/** Os provedores customizados também usam o chaveiro. */
type AiApiKeyProviderId = (typeof AI_API_KEY_PROVIDER_IDS)[number] | AiCustomProviderId;
/** PATCH de uma chave: renomear e/ou substituir o segredo (ao menos um). */
declare const updateAiApiKeySchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    secret: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
type UpdateAiApiKeyInput = z.infer<typeof updateAiApiKeySchema>;
interface AiApiKeyDto {
    id: string;
    name: string;
    /** Em uso: entra no rodízio das gerações (OPE-179). */
    active: boolean;
    /** Principal (uma por provedor): Engramind, teste do provedor e "Todas" da assinatura do Go. Sempre em uso. */
    primary: boolean;
    /** Plano de cobrança (OPE-203); sem plano salvo = pago por uso. */
    billing: AiKeyBilling;
    /** Avisos do plano (créditos vencidos/esgotados, assinatura com valores diferentes na mesma conta). */
    billingNotices: string[];
    createdAt: string;
    updatedAt: string;
}

/**
 * Chaves de API nomeadas do provedor (aba Configuração, OPE-155/OPE-179): várias chaves, **várias em uso**
 * (rodízio por geração, com troca para a próxima quando uma falha) e **uma principal** (Engramind e
 * teste do provedor). Sem chave em uso o provedor fica "Não configurado". O segredo nunca é exibido.
 */
declare function ApiKeysCard({ provider, providerName }: {
    provider: AiApiKeyProviderId;
    providerName: string;
}): react.JSX.Element;

/** Modelos disponíveis no provedor (somente leitura, com busca). Lista longa: virtualizada. */
declare function AiModelsCard({ provider, dirty }: {
    provider: AiProviderId;
    dirty: boolean;
}): react.JSX.Element;

/** Linha de um modelo na busca: nome, id e o selo "grátis". */
declare function ModelOption({ model }: {
    model: AiModelDto;
}): react.JSX.Element;
interface ModelQuery {
    data?: AiModelDto[];
    isLoading: boolean;
    isError: boolean;
    error: unknown;
}
interface ModelPickerFieldProps {
    id: string;
    /** Provedor dos modelos listados (escopo dos favoritos); `null` enquanto não há provedor escolhido. */
    provider: string | null;
    models: ModelQuery;
    modelId: string | null;
    /** Erro de validação do campo (o erro ao listar os modelos é mostrado sem ele). */
    error?: string;
    disabled?: boolean;
    placeholder?: string;
    onPick: (model: AiModelDto) => void;
}
/**
 * Campo "Modelo" das features de IA: busca nos modelos do provedor (fuse.js do `SearchPicker`), com o
 * modelo salvo mostrado mesmo fora da lista e os favoritos do provedor (estrela) no topo.
 * Compartilhado pelas abas de IA, pelo Agente Opex e pelo Agente Mentor.
 */
declare function ModelPickerField({ id, provider, models, modelId, error, disabled, placeholder, onPick }: ModelPickerFieldProps): react.JSX.Element;
/** Campo da variante/raciocínio do modelo: "Padrão do modelo" (`null`) ou uma das variantes. */
declare function VariantSelectField({ id, label, variants, value, onChange }: {
    id: string;
    label: string;
    variants: readonly string[];
    value: string | null;
    onChange: (value: string | null) => void;
}): react.JSX.Element;

interface TemperatureInputProps {
    id: string;
    value: number | null | undefined;
    onChange: (value: number | null) => void;
    disabled?: boolean;
    "aria-invalid"?: boolean;
}
/** Campo de temperatura das telas de IA: 0 a 2, passo 0,1; vazio = padrão do modelo (`null`). */
declare function TemperatureInput({ id, value, onChange, disabled, ...rest }: TemperatureInputProps): react.JSX.Element;

interface ProviderUsageCardProps {
    /** Provedor consultado: `opencode` ou um dos provedores diretos (Gemini, Anthropic, OpenAI, DeepSeek, OpenCode Go). */
    provider: string;
    title: string;
    description: string;
    firstColumnLabel: string;
    emptyTitle: string;
    /** Provedores que não informam custo mostram só tokens (sem a coluna Custo). */
    showCost?: boolean;
    /** Painel prospectivo: informa desde quando há medição. */
    showCoverage?: boolean;
    /** Provedor com chaveiro (OPE-155): mostra o filtro "Chave de API". */
    keyFilter?: AiApiKeyProviderId;
    /** A aba já mostra a barra de filtros acima do card (compartilhada com outro card): não repete aqui. */
    hideFilters?: boolean;
}
/**
 * Painel de consumo de um provedor: filtro de período na URL (padrão Último mês), tabela por
 * recurso com o total e notas de cobertura. Métricas ausentes aparecem como `—`; totais parciais
 * são sinalizados, nunca apresentados como medição completa.
 */
declare function ProviderUsageCard({ provider, title, description, firstColumnLabel, emptyTitle, showCost, showCoverage, keyFilter, hideFilters }: ProviderUsageCardProps): react.JSX.Element;

declare const usageQuerySchema: z.ZodObject<{
    from: z.ZodPreprocess<z.ZodOptional<z.ZodISODateTime>, unknown>;
    to: z.ZodPreprocess<z.ZodOptional<z.ZodISODateTime>, unknown>;
    apiKey: z.ZodPreprocess<z.ZodOptional<z.ZodString>, unknown>;
}, z.core.$strip>;
type UsageQuery = z.infer<typeof usageQuerySchema>;
/** Provedores diretos com aba Consumo (o OpenCode e o JEV têm rotas fixas). */
declare const USAGE_PROVIDER_IDS: readonly ["gemini", "anthropic", "openai", "deepseek", "opencode-go", "command-code"];
/** Os provedores customizados também têm o painel de consumo (custo pelo preço manual do modelo). */
type UsageProviderId = (typeof USAGE_PROVIDER_IDS)[number] | `custom-${string}`;
/** Uma linha do painel: consumo de um recurso (feature ou agente) no período. */
interface ProviderUsageRow {
    key: string;
    label: string;
    requests: number;
    inputTokens: number | null;
    outputTokens: number | null;
    totalTokens: number | null;
    costUsd: number | null;
}
type ProviderUsageTotals = Omit<ProviderUsageRow, "key" | "label">;
interface ProviderUsageSummary {
    rows: ProviderUsageRow[];
    total: ProviderUsageTotals;
    /** Início da cobertura: instante do registro mais antigo do provedor, independente do período. */
    coverageFrom: string | null;
    /** Registros do período sem tokens de entrada (0 = medição completa da coluna). */
    missingInputRequests: number;
    /** Registros do período sem tokens de saída (0 = medição completa da coluna). */
    missingOutputRequests: number;
    /** Registros do período sem tokens totais (0 = medição completa). */
    missingTokenRequests: number;
    /** Registros do período sem custo (0 = medição completa). */
    missingCostRequests: number;
}

/** Uma linha de consumo: um recurso (origem ou feature de IA) no período consultado. */
type UsageBreakdownRow = ProviderUsageRow;
type UsageBreakdownTotals = ProviderUsageTotals;
interface UsageBreakdownTableProps {
    firstColumnLabel: string;
    rows: UsageBreakdownRow[];
    total: UsageBreakdownTotals;
    /** Provedores que não informam custo escondem a coluna (só tokens são medidos). */
    showCost?: boolean;
}
/**
 * Tabela de consumo segmentada por recurso, usada pelos painéis do OpenCode (origem), do JEV e
 * dos provedores diretos (feature de IA ou agente). Métricas desconhecidas aparecem como `—`,
 * nunca como zero; os tokens são abreviados com o número completo no `title`.
 */
declare function UsageBreakdownTable({ firstColumnLabel, rows, total, showCost }: UsageBreakdownTableProps): react.JSX.Element;

interface UsageKeyOption {
    value: string;
    label: string;
}

interface UsageRange {
    usageFrom: string;
    usageTo: string;
}
/**
 * Período dos painéis de consumo, na URL (`usageFrom`/`usageTo`). Padrão **Último mês**, como no
 * JEV e no OpenCode; o filtro é compartilhado pelos cards de todos os provedores.
 */
declare function useUsageRange(): {
    range: UsageRange;
    setRange: react.Dispatch<react.SetStateAction<UsageRange>>;
    defaults: UsageRange;
};

interface UsageFiltersBarProps {
    range: UsageRange;
    onRangeChange: (next: UsageRange) => void;
    /** Filtro "Chave de API" (provedores com chaveiro); `null` mostra só o período. */
    keyFilter: {
        value: string;
        options: UsageKeyOption[];
        setValue: (value: string) => void;
    } | null;
}
/** Filtros dos painéis de consumo: período (padrão Último mês) e, com chaveiro, a chave de API — ambos na URL. */
declare function UsageFiltersBar({ range, onRangeChange, keyFilter }: UsageFiltersBarProps): react.JSX.Element;

/** Seletor do filtro "Chave de API" dos painéis de consumo (fundo do card, como os demais filtros). */
declare function UsageKeySelect({ value, options, onChange }: {
    value: string;
    options: UsageKeyOption[];
    onChange: (value: string) => void;
}): react.JSX.Element;

interface UsageRefreshButtonProps {
    fetching: boolean;
    disabled?: boolean;
    onClick: () => void;
}
/** Ação Atualizar dos painéis de consumo, com o ícone girando enquanto a consulta está em curso. */
declare function UsageRefreshButton({ fetching, disabled, onClick }: UsageRefreshButtonProps): react.JSX.Element;

/**
 * Aba Consumo de um provedor com assinatura lida por ciclo (OpenCode Go, OPE-167; Command Code, OPE-190): os filtros
 * (período e chave, na URL) uma vez só, acima do card da assinatura e do uso medido do Opex — os dois leem os
 * mesmos filtros.
 */
declare function SubscriptionUsageTab({ provider, renderSubscription, usageTitle, usageDescription, usageEmptyTitle, }: {
    provider: UsageProviderId & AiApiKeyProviderId;
    renderSubscription: (query: UsageQuery | null) => ReactNode;
    usageTitle: string;
    usageDescription: string;
    usageEmptyTitle: string;
}): react.JSX.Element;

interface ProviderModelCardProps<T extends FieldValues> {
    form: UseFormReturn<T>;
    providers: AiProviderStatusDto[];
    onProviderChange?: (provider: AiProviderId) => void;
    /** Feature exclusiva de um provedor: esconde o seletor e usa este provedor. */
    fixedProvider?: AiProviderId;
    /** Caminho dos campos no formulário quando ficam aninhados (ex.: `opex.model` nos agentes rotineiros). */
    names?: ProviderModelNames;
    /** Esconde o seletor de agente do OpenCode (o formulário não tem o campo). */
    hideAgent?: boolean;
    /** Prefixo dos ids dos campos (vários cards na mesma tela). */
    idPrefix?: string;
    /** Caminho da lista de modelos de fallback no formulário (só com o OpenCode; OPE-181). */
    fallbacksName?: string;
}
interface ProviderModelNames {
    provider: string;
    model: string;
    agent: string;
    variant: string;
}
/** Provedor (só os conectados), modelo, agente (OpenCode) e variante/raciocínio. */
declare function ProviderModelCard<T extends FieldValues>({ form, providers, onProviderChange, fixedProvider, names, hideAgent, idPrefix, fallbacksName }: ProviderModelCardProps<T>): react.JSX.Element;

/** Campos comuns de prompt de uma feature de IA (amostragem do provedor e instruções). */
interface PromptSamplingFields {
    provider: AiProviderId | null;
    temperature: number | null;
    maxOutputTokens: number | null;
    instructions: string;
}
/**
 * Temperatura e máximo de tokens (só nos provedores com amostragem) e as instruções com "Restaurar
 * padrão" — compartilhado pelas features (Resumos de tarefas, Descritivo de versão de plugin).
 */
declare function PromptSamplingFieldsBlock({ form, idPrefix, defaultInstructions }: {
    form: UseFormReturn<PromptSamplingFields>;
    idPrefix: string;
    defaultInstructions: string;
}): react.JSX.Element;

interface AiProviderExtraOption {
    value: string;
    label: string;
    tooltip?: string;
    /** Antes (ex.: "Mesmo do agente") ou depois dos provedores (padrão: antes). */
    position?: "start" | "end";
}
interface AiProviderTabsProps {
    id: string;
    providers: readonly AiProviderStatusDto[];
    /** Provedores oferecidos, na ordem exibida. */
    allowed: readonly AiProviderId[];
    value: string | null;
    onChange: (next: string) => void;
    /** Opções que não são provedores do Opex (ex.: "Local", "Desligado"), sempre habilitadas. */
    extraOptions?: readonly AiProviderExtraOption[];
    /** Mostrado no lugar das abas quando nenhum provedor permitido está conectado e não há opção extra. */
    emptyText?: string;
    disabled?: boolean;
}
/**
 * Seletor de provedor das features de IA: só os conectados podem ser escolhidos (os demais ficam
 * desabilitados com "X: não conectado"). Compartilhado por `/integracoes/ia`, Agente Opex, Agente
 * Mentor e a aba Provedores do Engramind.
 */
declare function AiProviderTabs({ id, providers, allowed, value, onChange, extraOptions, emptyText, disabled }: AiProviderTabsProps): react.JSX.Element;

interface ModelSearchPickerProps {
    trigger: ReactElement;
    models: {
        data?: AiModelDto[];
        isLoading: boolean;
    };
    onPick: (model: AiModelDto) => void;
    footer?: ReactNode;
    disabled?: boolean;
    /** Lista na largura do gatilho (campos de formulário); gatilhos compactos usam a largura própria. */
    matchTriggerWidth?: boolean;
    align?: "start" | "center" | "end";
}
/** Busca de modelos do OpenCode (configurações dos papéis e troca de modelo na mesa e no fork), com os favoritos no topo. */
declare function ModelSearchPicker({ trigger, models, onPick, footer, disabled, matchTriggerWidth, align }: ModelSearchPickerProps): react.JSX.Element;

interface ModelVariantValue {
    model: string | null;
    variant: string | null;
}
interface ModelVariantFieldsProps {
    id: string;
    value: ModelVariantValue;
    onChange: (next: ModelVariantValue) => void;
    models: {
        data?: AiModelDto[];
        isError?: boolean;
        isLoading: boolean;
        error?: unknown;
    };
    /** Rodapé da busca para limpar o modelo (ex.: "Usar o modelo padrão do agente"); ausente = sem rodapé. */
    clearLabel?: string;
    placeholder?: string;
    disabled?: boolean;
}
/**
 * Campos **Modelo** (busca de modelos do OpenCode) e **Variante (raciocínio)**, esta só quando o
 * modelo tem variantes. Compartilhados pelas etapas da configuração (padrão e central) e pela
 * configuração de modelos da mesa e do fork. Fragmento: os campos entram na grade do pai.
 * Trocar o modelo zera a variante.
 */
declare function ModelVariantFields({ id, value, onChange, models, clearLabel, placeholder, disabled }: ModelVariantFieldsProps): react.JSX.Element;

/** Escolha atual: `model: null` = padrão do agente; `overridden` = trocada só aqui. */
interface ModelChoice$1 {
    model: string | null;
    variant: string | null;
    overridden: boolean;
}
/** Troca pedida (`model: null` = voltar ao padrão). */
interface ModelChoiceInput {
    model: string | null;
    variant: string | null;
}
interface ModelOverridePickerProps {
    id: string;
    /** Contexto do seletor para leitores de tela e dica: "Modelo do Plano" na mesa, "Modelo" no fork. */
    label: string;
    choice: ModelChoice$1;
    disabled?: boolean;
    onChange: (input: ModelChoiceInput) => void;
    /** Catálogo já carregado (ex.: pela rota do portal); ausente = `useAiModels("opencode")`. */
    models?: {
        data?: AiModelDto[];
        isLoading: boolean;
    };
    className?: string;
}
/**
 * Troca do modelo (e da variante) no chat do Agente Maddox (a mesa e o fork usam o popover "Modelos por etapa"): busca de modelos do OpenCode, variante quando
 * o modelo tem variantes e "Voltar ao padrão". Vale a partir do próximo turno.
 */
declare function ModelOverridePicker({ id, label, choice, disabled, onChange, models: provided, className }: ModelOverridePickerProps): react.JSX.Element;

/** Um modelo (`provedor/modelo`) e a variante — item da lista de fallback. */
declare const modelChoiceSchema: z.ZodObject<{
    model: z.ZodString;
    variant: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
type ModelChoice = z.infer<typeof modelChoiceSchema>;

interface FallbackModelsFieldProps {
    id: string;
    value: ModelChoice[];
    onChange: (next: ModelChoice[]) => void;
    models: {
        data?: AiModelDto[];
        isLoading: boolean;
    };
    /** Modelo principal do papel (o fallback igual a ele é apontado como erro). */
    primary: {
        model: string | null;
        variant: string | null;
    };
}
/** Problema de um item da lista (mesma regra do schema): igual ao principal ou repetido. */
declare function fallbackIssue(list: ModelChoice[], index: number, primary: {
    model: string | null;
    variant: string | null;
}): string | null;
/** Texto curto da lista ("GPT-5 (high) → DeepSeek V3"), para o resumo herdado. */
declare function describeFallbacks(list: ModelChoice[] | null | undefined, models?: AiModelDto[]): string;
/**
 * Lista ordenada de modelos de fallback do OpenCode (até 5): tentados em ordem quando o modelo
 * principal (ou o anterior da lista) falha no provedor. Ordem por arrastar (dnd-kit). Compartilhada
 * pelas mesas, agentes (Adversário, Arquiteto, Revisor, Refinador, Maddox) e rotineiros (OPE-181).
 */
declare function FallbackModelsField({ id, value, onChange, models, primary }: FallbackModelsFieldProps): react.JSX.Element;

declare const FAVORITE_MODEL_LABEL = "Favoritar modelo";
declare const UNFAVORITE_MODEL_LABEL = "Remover dos favoritos";
/**
 * Estrela de favorito de uma opção de modelo. O clique do mouse não tira o foco da busca (↑/↓ seguem
 * funcionando); pelo teclado, Tab chega na estrela e Espaço/Enter alterna.
 */
declare function ModelFavoriteButton({ favorite, onToggle }: {
    favorite: boolean;
    onToggle: () => void;
}): react.JSX.Element;

interface ModelFavoritePickerProps {
    pinFirst?: (item: AiModelDto) => boolean;
    renderItemAction?: (item: AiModelDto) => ReactNode;
}
/**
 * Props do `SearchPicker` de modelos ligadas aos favoritos: estrela em cada opção e favoritos do
 * provedor no topo. Sem provedor (ex.: campo esperando a escolha do provedor), devolve vazio.
 * Compartilhado por `ModelPickerField` e `ModelSearchPicker`.
 */
declare function useModelFavoritePicker(provider: string | null | undefined): ModelFavoritePickerProps;

/** Consultas dos provedores de IA (situação, modelos, agentes e skills do OpenCode). */
declare const AI_QUERY_KEY = "ai";
/** Situação dos provedores de texto, derivada da lista de integrações (status ao vivo). Com
 * `includeAll`, inclui também o JEV (decisão estruturada) — usado pela feature "Tags de tarefas". */
declare function toProviderStatuses(integrations: readonly IntegrationListItemDto[], includeAll?: boolean): AiProviderStatusDto[];
declare function useAiProviderStatuses(includeAll?: boolean): {
    providers: AiProviderStatusDto[];
    data: IntegrationListItemDto[];
    error: Error;
    isError: true;
    isPending: false;
    isLoading: false;
    isLoadingError: false;
    isRefetchError: true;
    isSuccess: false;
    isPlaceholderData: false;
    status: "error";
    dataUpdatedAt: number;
    errorUpdatedAt: number;
    failureCount: number;
    failureReason: Error | null;
    errorUpdateCount: number;
    isFetched: boolean;
    isFetchedAfterMount: boolean;
    isFetching: boolean;
    isInitialLoading: boolean;
    isPaused: boolean;
    isRefetching: boolean;
    isStale: boolean;
    isEnabled: boolean;
    refetch: (options?: _tanstack_react_query.RefetchOptions) => Promise<_tanstack_react_query.QueryObserverResult<IntegrationListItemDto[], Error>>;
    fetchStatus: _tanstack_react_query.FetchStatus;
} | {
    providers: AiProviderStatusDto[];
    data: IntegrationListItemDto[];
    error: null;
    isError: false;
    isPending: false;
    isLoading: false;
    isLoadingError: false;
    isRefetchError: false;
    isSuccess: true;
    isPlaceholderData: false;
    status: "success";
    dataUpdatedAt: number;
    errorUpdatedAt: number;
    failureCount: number;
    failureReason: Error | null;
    errorUpdateCount: number;
    isFetched: boolean;
    isFetchedAfterMount: boolean;
    isFetching: boolean;
    isInitialLoading: boolean;
    isPaused: boolean;
    isRefetching: boolean;
    isStale: boolean;
    isEnabled: boolean;
    refetch: (options?: _tanstack_react_query.RefetchOptions) => Promise<_tanstack_react_query.QueryObserverResult<IntegrationListItemDto[], Error>>;
    fetchStatus: _tanstack_react_query.FetchStatus;
} | {
    providers: AiProviderStatusDto[];
    data: undefined;
    error: Error;
    isError: true;
    isPending: false;
    isLoading: false;
    isLoadingError: true;
    isRefetchError: false;
    isSuccess: false;
    isPlaceholderData: false;
    status: "error";
    dataUpdatedAt: number;
    errorUpdatedAt: number;
    failureCount: number;
    failureReason: Error | null;
    errorUpdateCount: number;
    isFetched: boolean;
    isFetchedAfterMount: boolean;
    isFetching: boolean;
    isInitialLoading: boolean;
    isPaused: boolean;
    isRefetching: boolean;
    isStale: boolean;
    isEnabled: boolean;
    refetch: (options?: _tanstack_react_query.RefetchOptions) => Promise<_tanstack_react_query.QueryObserverResult<IntegrationListItemDto[], Error>>;
    fetchStatus: _tanstack_react_query.FetchStatus;
} | {
    providers: AiProviderStatusDto[];
    data: undefined;
    error: null;
    isError: false;
    isPending: true;
    isLoading: true;
    isLoadingError: false;
    isRefetchError: false;
    isSuccess: false;
    isPlaceholderData: false;
    status: "pending";
    dataUpdatedAt: number;
    errorUpdatedAt: number;
    failureCount: number;
    failureReason: Error | null;
    errorUpdateCount: number;
    isFetched: boolean;
    isFetchedAfterMount: boolean;
    isFetching: boolean;
    isInitialLoading: boolean;
    isPaused: boolean;
    isRefetching: boolean;
    isStale: boolean;
    isEnabled: boolean;
    refetch: (options?: _tanstack_react_query.RefetchOptions) => Promise<_tanstack_react_query.QueryObserverResult<IntegrationListItemDto[], Error>>;
    fetchStatus: _tanstack_react_query.FetchStatus;
} | {
    providers: AiProviderStatusDto[];
    data: undefined;
    error: null;
    isError: false;
    isPending: true;
    isLoadingError: false;
    isRefetchError: false;
    isSuccess: false;
    isPlaceholderData: false;
    status: "pending";
    dataUpdatedAt: number;
    errorUpdatedAt: number;
    failureCount: number;
    failureReason: Error | null;
    errorUpdateCount: number;
    isFetched: boolean;
    isFetchedAfterMount: boolean;
    isFetching: boolean;
    isLoading: boolean;
    isInitialLoading: boolean;
    isPaused: boolean;
    isRefetching: boolean;
    isStale: boolean;
    isEnabled: boolean;
    refetch: (options?: _tanstack_react_query.RefetchOptions) => Promise<_tanstack_react_query.QueryObserverResult<IntegrationListItemDto[], Error>>;
    fetchStatus: _tanstack_react_query.FetchStatus;
} | {
    providers: AiProviderStatusDto[];
    data: IntegrationListItemDto[];
    isError: false;
    error: null;
    isPending: false;
    isLoading: false;
    isLoadingError: false;
    isRefetchError: false;
    isSuccess: true;
    isPlaceholderData: true;
    status: "success";
    dataUpdatedAt: number;
    errorUpdatedAt: number;
    failureCount: number;
    failureReason: Error | null;
    errorUpdateCount: number;
    isFetched: boolean;
    isFetchedAfterMount: boolean;
    isFetching: boolean;
    isInitialLoading: boolean;
    isPaused: boolean;
    isRefetching: boolean;
    isStale: boolean;
    isEnabled: boolean;
    refetch: (options?: _tanstack_react_query.RefetchOptions) => Promise<_tanstack_react_query.QueryObserverResult<IntegrationListItemDto[], Error>>;
    fetchStatus: _tanstack_react_query.FetchStatus;
};
/** Modelos do provedor. `kind: "embedding"` lista os de embedding (Gemini e OpenAI; usado pelo Engramind). */
declare const useAiModels: (provider: AiProviderId | null, enabled?: boolean, kind?: "chat" | "embedding") => _tanstack_react_query.UseQueryResult<AiModelDto[], Error>;
/** Recarrega a lista ignorando o cache do servidor. */
declare function useRefreshAiModels(provider: AiProviderId): () => Promise<string | number | AiModelDto[]>;
declare const useAiAgents: (enabled: boolean) => _tanstack_react_query.UseQueryResult<AiAgentDto[], Error>;
/** Skills instaladas no servidor OpenCode (sem o conteúdo). */
declare const useAiSkills: (enabled: boolean) => _tanstack_react_query.UseQueryResult<AiSkillDto[], Error>;
/** Recarrega a lista de skills ignorando o cache do servidor. */
declare function useRefreshAiSkills(): () => Promise<string | number | AiSkillDto[]>;

/** Chaves de API nomeadas de um provedor de IA (OPE-155). O segredo nunca volta do servidor. */
declare const aiApiKeysKey: (provider: AiApiKeyProviderId) => readonly ["ai", "api-keys", AiApiKeyProviderId];
/** `provider` nulo = sem chaveiro (ex.: painel do OpenCode): a consulta fica desligada. */
declare function useAiApiKeys(provider: AiApiKeyProviderId | null): _tanstack_react_query.UseQueryResult<AiApiKeyDto[], Error>;
declare function useCreateAiApiKey(provider: AiApiKeyProviderId): _tanstack_react_query.UseMutationResult<AiApiKeyDto[], Error, {
    name: string;
    secret: string;
}, unknown>;
declare function useUpdateAiApiKey(provider: AiApiKeyProviderId, success?: string): _tanstack_react_query.UseMutationResult<AiApiKeyDto[], Error, {
    id: string;
    input: UpdateAiApiKeyInput;
}, unknown>;
/** Plano de cobrança da chave (OPE-203): o custo efetivo dos rotineiros é recalculado no servidor. */
declare function useUpdateAiKeyBilling(provider: AiApiKeyProviderId): _tanstack_react_query.UseMutationResult<AiApiKeyDto[], Error, {
    id: string;
    billing: AiKeyBilling;
}, unknown>;
declare function useRemoveAiApiKey(provider: AiApiKeyProviderId): _tanstack_react_query.UseMutationResult<AiApiKeyDto[], Error, string, unknown>;
/** Pôr ou tirar a chave do rodízio (OPE-179); sem principal, a chave posta em uso vira a principal. */
declare function useToggleAiApiKey(provider: AiApiKeyProviderId): _tanstack_react_query.UseMutationResult<AiApiKeyDto[], Error, {
    id: string;
} & {
    selected: boolean;
}, {
    previous: AiApiKeyDto[] | undefined;
}>;
/** Tornar principal: a chave também entra em uso. */
declare function useMakePrimaryAiApiKey(provider: AiApiKeyProviderId): _tanstack_react_query.UseMutationResult<AiApiKeyDto[], Error, string, {
    previous: AiApiKeyDto[] | undefined;
}>;
/** Chaveiro ao vivo: mudanças em outra aba (ou por outro caminho) relêem a lista e o que depende dela. */
declare function useAiApiKeysRealtime(provider: AiApiKeyProviderId): void;

interface ModelFavoriteDto {
    provider: string;
    model: string;
}

type Toggle = ModelFavoriteDto & {
    favorite: boolean;
};
interface AiModelFavorites {
    favorites: readonly ModelFavoriteDto[];
    isFavorite: (provider: string, model: string) => boolean;
    /** Favorita (`favorite: true`) ou desfavorita o modelo (otimista; reverte com aviso se o servidor recusar). */
    setFavorite: (input: Toggle) => void;
}
/** Mantém o cache dos favoritos atualizado quando outra aba ou máquina muda a lista. */
declare function useAiModelFavoritesRealtime(): void;
/**
 * Modelos de IA favoritos, compartilhados por todas as buscas de modelo do app (fonte única: o
 * servidor). Favoritar num seletor reflete em todos os outros.
 */
declare function useAiModelFavorites(): AiModelFavorites;

/** Provedores de IA customizados (OpenAI compatible): lista, criar, editar e excluir. */
declare const AI_CUSTOM_PROVIDERS_KEY: readonly ["ai", "custom-providers"];
declare function useAiCustomProviders(): _tanstack_react_query.UseQueryResult<AiCustomProviderDto[], Error>;
declare function useCreateAiCustomProvider(): _tanstack_react_query.UseMutationResult<AiCustomProviderDto, Error, {
    name: string;
    baseUrl: string;
    manualModels?: {
        id: string;
        label?: string | undefined;
        inputUsdPerM?: number | undefined;
        outputUsdPerM?: number | undefined;
    }[] | undefined;
}, unknown>;
declare function useUpdateAiCustomProvider(slug: string): _tanstack_react_query.UseMutationResult<AiCustomProviderDto, Error, {
    name?: string | undefined;
    baseUrl?: string | undefined;
    manualModels?: {
        id: string;
        label?: string | undefined;
        inputUsdPerM?: number | undefined;
        outputUsdPerM?: number | undefined;
    }[] | undefined;
}, unknown>;
declare function useDeleteAiCustomProvider(slug: string): _tanstack_react_query.UseMutationResult<{
    slug: string;
}, Error, void, unknown>;
/** Outra aba ou o servidor mudou os provedores customizados: relê a lista e a central. */
declare function useAiCustomProvidersRealtime(): void;

/** Consumo medido de um provedor (OpenCode ou provedor direto), com atualização por Pusher. */
declare function useProviderUsage(provider: string, query: UsageQuery | null): _tanstack_react_query.UseQueryResult<ProviderUsageSummary, Error>;

type JevUsageQuery = ReturnType<typeof usageQuerySchema.parse>;
/** Consumo de uma feature de IA no período. Métricas ausentes ficam `null`. */
interface JevUsageFeatureRow {
    feature: string;
    label: string;
    requests: number;
    inputTokens: number | null;
    outputTokens: number | null;
    totalTokens: number | null;
    costUsd: number | null;
}
interface JevUsageSummary {
    requests: number;
    failedRequests: number;
    inputTokens: number | null;
    outputTokens: number | null;
    totalTokens: number | null;
    costUsd: number | null;
    reconstructedRequests: number;
    missingTokenRequests: number;
    missingCostRequests: number;
    /** Uma linha por recurso que consumiu o JEV no período, do maior custo para o menor. */
    features: JevUsageFeatureRow[];
}

declare function useJevUsage(query: JevUsageQuery | null): _tanstack_react_query.UseQueryResult<JevUsageSummary, Error>;

/**
 * Filtro "Chave de API" dos painéis de consumo (OPE-155), na URL (`usageKey`, padrão Todas). Um id
 * que não existe mais no provedor volta para "Todas". Sem chaveiro (`null`), vale sempre "Todas".
 */
declare function useUsageKeyFilter(provider: AiApiKeyProviderId | null): {
    value: string;
    options: UsageKeyOption[];
    setValue: (usageKey: string) => void;
    reset: () => void;
};

interface AiClientOptions extends AiHubOptions, AiProviderPageOptions {
    /** Páginas próprias abaixo do hub (ex.: `centrais/:id` no Opex). */
    hubPages?: readonly IntegrationClientPage[];
}
/** Adaptadores de cliente do hub, dos provedores fixos e dos customizados. */
declare function aiClientAdapters(options?: AiClientOptions): IntegrationClientAdapter[];

export { AI_CUSTOM_PROVIDERS_KEY, AI_PROVIDERS_TAB_ID, AI_QUERY_KEY, type AiClientOptions, AiEditorForm, type AiHubOptions, type AiHubTab, type AiHubTabProps, type AiModelFavorites, AiModelsCard, AiProviderEditorForm, type AiProviderExtraOption, type AiProviderExtraTab, type AiProviderPageOptions, AiProviderTabs, AiProvidersTab, ApiKeysCard, CustomProviderCard, CustomProviderDialog, FAVORITE_MODEL_LABEL, FallbackModelsField, type ModelChoice$1 as ModelChoice, type ModelChoiceInput, ModelFavoriteButton, type ModelFavoritePickerProps, ModelOption, ModelOverridePicker, ModelPickerField, ModelSearchPicker, ModelVariantFields, type ModelVariantValue, type PromptSamplingFields, PromptSamplingFieldsBlock, ProviderModelCard, ProviderUsageCard, SubscriptionUsageTab, TemperatureInput, UNFAVORITE_MODEL_LABEL, UsageBreakdownTable, UsageFiltersBar, UsageKeySelect, type UsageRange, UsageRefreshButton, VariantSelectField, aiApiKeysKey, aiClientAdapters, describeFallbacks, fallbackIssue, toProviderStatuses, useAiAgents, useAiApiKeys, useAiApiKeysRealtime, useAiCustomProviders, useAiCustomProvidersRealtime, useAiModelFavorites, useAiModelFavoritesRealtime, useAiModels, useAiProviderStatuses, useAiSkills, useCreateAiApiKey, useCreateAiCustomProvider, useDeleteAiCustomProvider, useJevUsage, useMakePrimaryAiApiKey, useModelFavoritePicker, useProviderUsage, useRefreshAiModels, useRefreshAiSkills, useRemoveAiApiKey, useToggleAiApiKey, useUpdateAiApiKey, useUpdateAiCustomProvider, useUpdateAiKeyBilling, useUsageKeyFilter, useUsageRange };
