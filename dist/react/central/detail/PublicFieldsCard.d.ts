import { type PublicFieldDef, type PublicFieldValue } from "../../../index";
import type { IntegrationDetailDto } from "../../../core/dto";
import { type PublicDraft } from "./draft";
interface PublicFieldsCardProps {
    fields: readonly PublicFieldDef[];
    data: IntegrationDetailDto;
    publicValues: PublicDraft;
    setPublic: (key: string, value: PublicFieldValue | "") => void;
    readOnly?: boolean;
    /** Título do card (padrão "Campos públicos"). */
    title?: string;
    /** Descrição do card (padrão: o aviso de texto simples). */
    description?: string;
    /** Atributos extras do card (ex.: o destaque dos guias do app). */
    target?: Record<string, string | undefined>;
    /** Atraso da entrada (cards empilhados). */
    delay?: number;
}
/** Descrição padrão do card "Campos públicos" (o skeleton das abas hospedadas reserva o mesmo texto). */
export declare const PUBLIC_FIELDS_DESCRIPTION = "Salvos em texto simples; vis\u00EDveis para quem acessa esta integra\u00E7\u00E3o.";
/**
 * Card "Campos públicos": campos em texto simples (tokens com campo próprio). Campos com
 * `visibleWhen` só aparecem quando a condição vale no rascunho; o valor escondido é preservado.
 */
export declare function PublicFieldsCard({ fields, data, publicValues, setPublic, readOnly, title, description, target, delay }: PublicFieldsCardProps): import("react").JSX.Element;
export {};
