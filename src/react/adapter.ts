import type { ComponentType, Dispatch, ReactNode, SetStateAction } from "react"
import type { IntegrationDefinition } from "../core/definition"
import type { IntegrationCapabilities, IntegrationDetailDto } from "../core/dto"
import type { Draft } from "./central/detail/draft"

/**
 * Contrato de adaptador — parte de CLIENTE. Liga-se à definição pura pelo `id` (ou pelo `kind`) e só
 * declara o que a integração desenha além do padrão: o formulário próprio (com abas e cards) e as
 * páginas por subcaminho. Sem adaptador de cliente, a integração usa o editor padrão.
 */

export interface IntegrationEditorFormProps {
    def: IntegrationDefinition
    data: IntegrationDetailDto
    draft: Draft
    setDraft: Dispatch<SetStateAction<Draft>>
    dirty: boolean
    pending: boolean
    onSave: () => Promise<boolean>
    onUndo: () => void
    onExplore?: () => void
    /** Sem permissão de editar: os campos ficam desabilitados e as ações de salvar somem. */
    readOnly: boolean
    /** Ações liberadas a quem abriu a página (`data.capabilities`, tudo liberado quando o app não informa). */
    capabilities: IntegrationCapabilities
}

export interface IntegrationPageProps {
    /** Parâmetros do subcaminho (`centrais/:id` → `params.id`). */
    params: Record<string, string>
    /** Segmentos depois do caminho da integração. */
    rest: string[]
}

export interface IntegrationClientPage {
    /** Relativo ao caminho da integração (ex.: `centrais/:id`). */
    readonly path: string
    readonly component: ComponentType<IntegrationPageProps>
}

export interface IntegrationClientAdapter {
    readonly id?: string
    readonly kind?: string
    /** Substitui o formulário padrão (ex.: abas do GitHub, dos Agentes de IA). */
    readonly editor?: ComponentType<IntegrationEditorFormProps>
    /** Cards extras no editor padrão, abaixo dos campos (ex.: Tokens de sistema da API interna). */
    readonly cards?: ComponentType<IntegrationEditorFormProps>
    /**
     * `false`: o editor padrão não mostra o rodapé "Desfazer"/"Salvar" — os cards cuidam do próprio salvamento e
     * ocupam a tela (ex.: o editor da Landing Page, que publica por conta própria). Padrão: `true`.
     */
    readonly formActions?: boolean
    /** Páginas próprias abaixo do caminho da integração. */
    readonly pages?: readonly IntegrationClientPage[]
}

export function defineIntegrationClient(adapter: IntegrationClientAdapter): IntegrationClientAdapter {
    return adapter
}

/** Acrescenta ou troca editor, cards e páginas de um adaptador existente, sem copiá-lo. */
export function extendIntegrationClient(adapter: IntegrationClientAdapter, extension: Omit<IntegrationClientAdapter, "id" | "kind">): IntegrationClientAdapter {
    return { ...adapter, ...extension, pages: [...(adapter.pages ?? []), ...(extension.pages ?? [])] }
}

/** Peças pontuais que o app pode trocar (ex.: o `Textarea` com modo Vim do Opex) e avisos próprios. */
export interface IntegrationsSlots {
    /** Aviso exibido no topo das rotinas (ex.: prévia sem agendador automático). */
    cronsNotice?: ReactNode
    /**
     * Integração inexistente ou sem acesso (caminho desconhecido ou detalhe recusado): o app pode mostrar a própria
     * página 404 genérica, sem revelar se a integração existe.
     */
    notFound?: ReactNode
    /**
     * Atributos extras de um elemento destacável dos módulos (ex.: o `guideTarget` dos guias do app), pelo id do
     * elemento (ex.: `perfix.versao`). Sem ele, os módulos não marcam nada.
     */
    targetProps?: (id: string) => Record<string, string | undefined>
    /** Renderizador de Markdown do app (ex.: termos de uso). Sem ele, o texto aparece cru, com as quebras de linha. */
    renderMarkdown?: (markdown: string) => ReactNode
}
