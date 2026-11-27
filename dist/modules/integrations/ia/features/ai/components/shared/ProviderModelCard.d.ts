import * as React from 'react';
import { FieldValues, UseFormReturn } from 'react-hook-form';
import { a as AiProviderStatusDto, A as AiProviderId } from '../../../../../../../providers-CEVJvx5c.js';
import '../../../../../../../definition-ELfpJZ_a.js';
import '../../../../../../../crons-C8xbExL1.js';
import '../../../../../../../schedule-nqa7kdJS.js';
import '../../../../../../../fields-PhumHk9B.js';

/** Campos de provedor compartilhados pelas features de IA. */
interface ProviderModelFields {
    /** Ausente quando a feature é exclusiva de um provedor (ex.: "Estimar prazos" → OpenCode). */
    provider?: AiProviderId | null;
    model: string | null;
    agent: string | null;
    variant: string | null;
}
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
declare function ProviderModelCard<T extends FieldValues>({ form, providers, onProviderChange, fixedProvider, names, hideAgent, idPrefix, fallbacksName }: ProviderModelCardProps<T>): React.JSX.Element;

export { ProviderModelCard, type ProviderModelFields, type ProviderModelNames };
