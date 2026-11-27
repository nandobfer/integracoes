import * as React from 'react';
import { a as AiProviderStatusDto, A as AiProviderId } from '../../../../../../providers-CEVJvx5c.js';
import '../../../../../../definition-ELfpJZ_a.js';
import '../../../../../../crons-C8xbExL1.js';
import '../../../../../../schedule-nqa7kdJS.js';
import '../../../../../../fields-PhumHk9B.js';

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
declare function AiProviderTabs({ id, providers, allowed, value, onChange, extraOptions, emptyText, disabled }: AiProviderTabsProps): React.JSX.Element;

export { type AiProviderExtraOption, AiProviderTabs };
