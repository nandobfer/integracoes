import { type Dispatch, type SetStateAction } from "react";
import { type IntegrationDef, type IntegrationId } from "../../../index";
import type { IntegrationDetailDto } from "../../../core/dto";
import { type Draft } from "./draft";
export interface IntegrationDraftState {
    draft: Draft;
    setDraft: Dispatch<SetStateAction<Draft>>;
    dirty: boolean;
    pending: boolean;
    /** Salva o rascunho; `true` se salvou. */
    save: () => Promise<boolean>;
    undo: () => void;
}
/**
 * Rascunho do formulário de uma integração: alterações, validação (o mesmo schema do servidor e o campo obrigatório do
 * modo escolhido), gravação com toast e desfazer. Usado pela página da integração e pelas integrações hospedadas como
 * aba de outra página (`HostedIntegrationPanel`).
 */
export declare function useIntegrationDraft(id: IntegrationId, def: IntegrationDef, data: IntegrationDetailDto): IntegrationDraftState;
