import type { GuideDetailDto } from "../index";
/** Ativo (exige versão publicada), arquivar (com confirmação) e desarquivar. Guia inativo ou arquivado não aparece para ninguém. */
export declare function GuideStatusControls({ detail, canEdit }: {
    detail: GuideDetailDto;
    canEdit: boolean;
}): import("react").JSX.Element | null;
/** Versões publicadas do guia: selo "Vigente", "Ver" e, para quem edita, "Tornar ativa" (auditado). */
export declare function GuideHistory({ detail, canEdit, onView }: {
    detail: GuideDetailDto;
    canEdit: boolean;
    onView: (versao: number) => void;
}): import("react").JSX.Element;
/** "Ver" uma versão do histórico (somente leitura, pela prévia do app). */
export declare function GuideVersionModal({ guideId, rota, versao, onClose }: {
    guideId: string;
    rota: string;
    versao: number | null;
    onClose: () => void;
}): import("react").JSX.Element;
/** Um guia: situação, aviso de elemento não encontrado, editor (ou leitura), histórico e "Ver" de uma versão. */
export declare function GuideDetailView({ id, canEdit, onBack }: {
    id: string;
    canEdit: boolean;
    onBack: () => void;
}): import("react").JSX.Element;
