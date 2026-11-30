import { type FieldValues, type UseFormReturn } from "react-hook-form";
import { type AiProviderId, type AiProviderStatusDto } from "../../../../ai/providers";
/** Campos de provedor compartilhados pelas features de IA. */
export interface ProviderModelFields {
    /** Ausente quando a feature é exclusiva de um provedor (ex.: "Estimar prazos" → OpenCode). */
    provider?: AiProviderId | null;
    model: string | null;
    agent: string | null;
    variant: string | null;
}
interface ProviderModelCardProps<T extends FieldValues> {
    form: UseFormReturn<T>;
    providers: AiProviderStatusDto[];
    /**
     * Troca de provedor. O card NÃO grava o campo sozinho: sem este handler, o clique no provedor não faz nada. Quem usa
     * grava o provedor e limpa o que depende dele (modelo, variante, agente e reservas).
     */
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
export interface ProviderModelNames {
    provider: string;
    model: string;
    agent: string;
    variant: string;
}
/** Provedor (só os conectados), modelo, agente (OpenCode) e variante/raciocínio. */
export declare function ProviderModelCard<T extends FieldValues>({ form, providers, onProviderChange, fixedProvider, names, hideAgent, idPrefix, fallbacksName }: ProviderModelCardProps<T>): import("react").JSX.Element;
export {};
