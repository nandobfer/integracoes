import type { Dispatch, SetStateAction } from "react";
import type { IntegrationDetailDto } from "../../../core/dto";
import { type Draft } from "../../../react/central/detail/draft";
interface AuthMethodsCardProps {
    data: IntegrationDetailDto;
    draft: Draft;
    setDraft: Dispatch<SetStateAction<Draft>>;
    readOnly?: boolean;
    /** Leva à aba Google (dica do Google sem credenciais). */
    onOpenGoogle?: () => void;
}
/** Credenciais do Google no rascunho (o segredo pode estar sendo trocado ou limpo). */
export declare function googleConfiguredInDraft(data: IntegrationDetailDto, draft: Draft): boolean;
/**
 * "Provedores de entrada": um interruptor por provedor, com o que a tela de entrada mostra depois de salvar. Ao menos um
 * método fica ligado: sem o Google utilizável, e-mail e senha fica travado ligado.
 */
export declare function AuthMethodsCard({ data, draft, setDraft, readOnly, onOpenGoogle }: AuthMethodsCardProps): import("react").JSX.Element;
export {};
