import { type GuideSituation } from "../index";
/** Novo guia: a tela vem do seletor com busca (catálogo do app); uma tela só tem um guia. */
export declare function NewGuideDialog({ open, onOpenChange, onCreated }: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onCreated: (id: string) => void;
}): import("react").JSX.Element;
/** Lista dos guias: tela, título, ativo, versão vigente, publicação e o aviso de elemento não encontrado. */
export declare function GuidesList({ situacao, onSituacao, canEdit, onOpen }: {
    situacao: GuideSituation;
    onSituacao: (situacao: GuideSituation) => void;
    canEdit: boolean;
    onOpen: (id: string) => void;
}): import("react").JSX.Element;
