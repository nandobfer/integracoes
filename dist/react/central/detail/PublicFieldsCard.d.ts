import { type PublicFieldDef, type PublicFieldValue } from "../../../index";
import type { IntegrationDetailDto } from "../../../core/dto";
import { type PublicDraft } from "./draft";
interface PublicFieldsCardProps {
    fields: readonly PublicFieldDef[];
    data: IntegrationDetailDto;
    publicValues: PublicDraft;
    setPublic: (key: string, value: PublicFieldValue | "") => void;
    readOnly?: boolean;
}
/**
 * Card "Campos públicos": campos em texto simples (tokens com campo próprio). Campos com
 * `visibleWhen` só aparecem quando a condição vale no rascunho; o valor escondido é preservado.
 */
export declare function PublicFieldsCard({ fields, data, publicValues, setPublic, readOnly }: PublicFieldsCardProps): import("react").JSX.Element;
export {};
