import * as React from 'react';
import { ComponentType } from 'react';
import { LucideIcon } from 'lucide-react';
import { IntegrationEditorFormProps } from '../../../../../react/adapter.js';
import { TabAliases } from '../../../../../react/central/tabs/useIntegrationTab.js';
import '../../../../../../definition-ELfpJZ_a.js';
import '../../../../../../crons-C8xbExL1.js';
import '../../../../../../schedule-nqa7kdJS.js';
import '../../../../../../fields-PhumHk9B.js';
import '../../../../../../dto-Cl-HaLTZ.js';
import '../../../../../../log-format-0j9xpxM5.js';
import '../../../../../react/central/detail/draft.js';
import '../../../../../../schemas-DqR1QC9L.js';
import 'zod';
import '../../../../../react/ui/form-grid.js';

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
declare function AiEditorForm({ def, data, draft, setDraft, dirty, pending, onSave, onUndo, tabs, aliases, useHubEffects }: IntegrationEditorFormProps & AiHubOptions): React.JSX.Element;

export { AI_PROVIDERS_TAB_ID, AiEditorForm, type AiHubOptions, type AiHubTab, type AiHubTabProps };
