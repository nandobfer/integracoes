import * as React from 'react';
import { ComponentType } from 'react';
import { LucideIcon } from 'lucide-react';
import { IntegrationEditorFormProps } from '../../adapter.js';
import '../../../../definition-ELfpJZ_a.js';
import '../../../../crons-C8xbExL1.js';
import '../../../../schedule-nqa7kdJS.js';
import '../../../../fields-PhumHk9B.js';
import '../../../../dto-Cl-HaLTZ.js';
import '../../../../log-format-0j9xpxM5.js';
import './draft.js';
import '../../../../schemas-DqR1QC9L.js';
import 'zod';
import '../../ui/form-grid.js';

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
}): React.JSX.Element;

export { CronsEditorForm, type CronsExtraTab };
