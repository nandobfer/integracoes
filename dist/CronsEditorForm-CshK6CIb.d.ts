import * as react from 'react';
import { ComponentType } from 'react';
import { LucideIcon } from 'lucide-react';
import { a as IntegrationEditorFormProps } from './adapter-8WtV10Bi.js';

/** Aba extra da integração Crons declarada pelo app (ex.: Jobs e Observações do Agente Opex). */
interface CronsExtraTab {
    id: string;
    label: string;
    icon: LucideIcon;
    component: ComponentType;
}
/**
 * Página da integração Crons em abas: **Geral** (agendador, URL interna, secret e documentação),
 * **Rotinas** (lista das rotinas agendadas, com busca) e as abas extras do app (`extraTabs`).
 * Trocar de aba com alterações pede descarte.
 */
declare function CronsEditorForm({ def, data, draft, setDraft, dirty, pending, onSave, onUndo, onExplore, extraTabs }: IntegrationEditorFormProps & {
    extraTabs?: readonly CronsExtraTab[];
}): react.JSX.Element;

export { type CronsExtraTab as C, CronsEditorForm as a };
