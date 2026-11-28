import type { Dispatch, SetStateAction } from "react";
import type { SecretFieldDef } from "../../../index";
import type { IntegrationDetailDto } from "../../../core/dto";
import { type Draft } from "./draft";
interface SecretFieldsCardProps {
    fields: readonly SecretFieldDef[];
    data: IntegrationDetailDto;
    draft: Draft;
    setDraft: Dispatch<SetStateAction<Draft>>;
    readOnly?: boolean;
    /** Mostra o botão "Visualizar" (quem pode editar a integração). */
    canReveal?: boolean;
}
/** Card "Campos privados": segredos criptografados no servidor. */
export declare function SecretFieldsCard({ fields, data, draft, setDraft, readOnly, canReveal }: SecretFieldsCardProps): import("react").JSX.Element;
export {};
