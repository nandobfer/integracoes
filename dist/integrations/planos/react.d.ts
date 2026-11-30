import { type ComponentType } from "react";
import type { ZodType } from "zod";
import { type IntegrationClientAdapter } from "../../react/adapter";
import { type DragHandleProps } from "../../react/ui/sortable-list";
import { type PlanBase, type PlansSettingsDto } from "./index";
/**
 * Telas dos Planos: a lista (ordem = ordem de exibição) com adicionar, editar, ativar/inativar, reordenar arrastando e
 * excluir, gravada inteira pelo rodapé único "Desfazer"/"Salvar" da página (rascunho de card). O app injeta o
 * formulário de um plano, o resumo da linha, os campos extras (ex.: limiares) e um rodapé próprio (ex.: produtos no
 * gateway).
 */
type Extras = Record<string, unknown>;
/** Formulário de um plano (modal): novo (`isNew`) ou edição; o salvar da lista é que grava. `plan: null` fecha. */
export type PlanFormComponent<P extends PlanBase> = ComponentType<{
    plan: P | null;
    isNew: boolean;
    isCurrentDefault: boolean;
    onClose: () => void;
    onSubmit: (plan: P) => void;
}>;
/** Campos extras da lista (fazem parte do mesmo rascunho). */
export type PlanExtrasComponent = ComponentType<{
    value: Extras;
    onChange: (value: Extras) => void;
    disabled: boolean;
}>;
/** Guarda de saída com alterações não salvas do app. */
export type PlansUnsavedGuard = ComponentType<{
    dirty: boolean;
    enabled: boolean;
    onDiscard: () => void;
    onSave: () => Promise<boolean>;
}>;
export interface PlanosClientTexts {
    title?: string;
    description?: string;
    emptyDescription?: string;
    reorderTooltip?: string;
}
export interface PlanosClientOptions<P extends PlanBase = PlanBase> {
    /** Schema da gravação (`plansUpdateSchemaFor`), o mesmo da API. */
    updateSchema: ZodType;
    emptyPlan(id: string): P;
    /** Segunda linha da linha do plano (ex.: preço e benefícios). */
    summary(plan: P): string;
    PlanForm: PlanFormComponent<P>;
    Extras?: PlanExtrasComponent;
    /** Abaixo da lista, no mesmo card (ex.: produtos no gateway). */
    Footer?: ComponentType<{
        canEdit: boolean;
    }>;
    UnsavedGuard?: PlansUnsavedGuard;
    texts?: PlanosClientTexts;
}
export declare const plansKeys: {
    all: readonly ["plans"];
    settings: () => readonly ["plans", "settings"];
};
export declare function usePlansSettings(enabled?: boolean): import("@tanstack/react-query").UseQueryResult<PlansSettingsDto, Error>;
export declare function useSavePlans(): import("@tanstack/react-query").UseMutationResult<PlansSettingsDto, Error, Record<string, unknown>, unknown>;
/** Planos salvos por outra pessoa: o card recarrega a lista. */
export declare function usePlansRealtime(enabled?: boolean): void;
/** Linha de um plano: nome, resumo, selos e, com edição, ativo/inativo, editar e excluir. O padrão não sai nem desativa. */
export declare function PlanRow<P extends PlanBase>({ plan, summary, drag, canEdit, canRemove, onToggle, onEdit, onRemove }: {
    plan: P;
    summary: string;
    drag?: DragHandleProps;
    canEdit: boolean;
    canRemove: boolean;
    onToggle: (ativo: boolean) => void;
    onEdit: () => void;
    onRemove: () => void;
}): import("react").JSX.Element;
/**
 * Lista de planos (ordem = ordem de exibição): adicionar, editar, ativar/inativar, reordenar e excluir. Grava a lista
 * inteira (ao menos um plano) pelo rodapé único "Desfazer"/"Salvar" da página da integração. Sem edição, só a leitura.
 */
export declare function PlansEditor({ settings, canEdit, options }: {
    settings: PlansSettingsDto;
    canEdit: boolean;
    options: PlanosClientOptions;
}): import("react").JSX.Element;
/** Card dos planos: carregando, erro com "Tentar novamente", a lista e o rodapé do app. */
export declare function PlansCard({ readOnly, options }: {
    readOnly?: boolean;
    options: PlanosClientOptions;
}): import("react").JSX.Element;
/** Adaptador de cliente: o card dos planos no editor padrão (o rodapé da página grava a lista). */
export declare function planosClient<P extends PlanBase>(options: PlanosClientOptions<P>): IntegrationClientAdapter;
export {};
