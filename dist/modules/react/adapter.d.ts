import { Dispatch, SetStateAction, ComponentType, ReactNode } from 'react';
import { I as IntegrationDefinition } from '../../definition-ELfpJZ_a.js';
import { I as IntegrationDetailDto } from '../../dto-Cl-HaLTZ.js';
import { Draft } from './central/detail/draft.js';
import '../../crons-C8xbExL1.js';
import '../../schedule-nqa7kdJS.js';
import '../../fields-PhumHk9B.js';
import '../../log-format-0j9xpxM5.js';
import '../../schemas-DqR1QC9L.js';
import 'zod';
import './ui/form-grid.js';

/**
 * Contrato de adaptador — parte de CLIENTE. Liga-se à definição pura pelo `id` (ou pelo `kind`) e só
 * declara o que a integração desenha além do padrão: o formulário próprio (com abas e cards) e as
 * páginas por subcaminho. Sem adaptador de cliente, a integração usa o editor padrão.
 */
interface IntegrationEditorFormProps {
    def: IntegrationDefinition;
    data: IntegrationDetailDto;
    draft: Draft;
    setDraft: Dispatch<SetStateAction<Draft>>;
    dirty: boolean;
    pending: boolean;
    onSave: () => Promise<boolean>;
    onUndo: () => void;
    onExplore?: () => void;
}
interface IntegrationPageProps {
    /** Parâmetros do subcaminho (`centrais/:id` → `params.id`). */
    params: Record<string, string>;
    /** Segmentos depois do caminho da integração. */
    rest: string[];
}
interface IntegrationClientPage {
    /** Relativo ao caminho da integração (ex.: `centrais/:id`). */
    readonly path: string;
    readonly component: ComponentType<IntegrationPageProps>;
}
interface IntegrationClientAdapter {
    readonly id?: string;
    readonly kind?: string;
    /** Substitui o formulário padrão (ex.: abas do GitHub, da Inteligência Artificial). */
    readonly editor?: ComponentType<IntegrationEditorFormProps>;
    /** Cards extras no editor padrão, abaixo dos campos (ex.: Tokens de sistema da API interna). */
    readonly cards?: ComponentType<IntegrationEditorFormProps>;
    /** Páginas próprias abaixo do caminho da integração. */
    readonly pages?: readonly IntegrationClientPage[];
}
declare function defineIntegrationClient(adapter: IntegrationClientAdapter): IntegrationClientAdapter;
/** Acrescenta ou troca editor, cards e páginas de um adaptador existente, sem copiá-lo. */
declare function extendIntegrationClient(adapter: IntegrationClientAdapter, extension: Omit<IntegrationClientAdapter, "id" | "kind">): IntegrationClientAdapter;
/** Peças pontuais que o app pode trocar (ex.: o `Textarea` com modo Vim do Opex) e avisos próprios. */
interface IntegrationsSlots {
    /** Aviso exibido no topo das rotinas (ex.: prévia sem agendador automático). */
    cronsNotice?: ReactNode;
}

export { type IntegrationClientAdapter, type IntegrationClientPage, type IntegrationEditorFormProps, type IntegrationPageProps, type IntegrationsSlots, defineIntegrationClient, extendIntegrationClient };
