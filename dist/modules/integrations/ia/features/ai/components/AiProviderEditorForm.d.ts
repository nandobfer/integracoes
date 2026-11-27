import * as React from 'react';
import { ComponentType } from 'react';
import { LucideIcon } from 'lucide-react';
import { IntegrationEditorFormProps } from '../../../../../react/adapter.js';
import { A as AiProviderId } from '../../../../../../providers-CEVJvx5c.js';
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
declare function AiProviderEditorForm({ def, data, draft, setDraft, dirty, pending, onSave, onUndo, providerTabs }: IntegrationEditorFormProps & AiProviderPageOptions): React.JSX.Element;

export { AiProviderEditorForm, type AiProviderExtraTab, type AiProviderPageOptions };
