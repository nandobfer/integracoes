import { type GuideContent, type GuideDetailDto } from "../index";
/**
 * Publicar: nota opcional e "Mostrar de novo para quem já viu" (desligado: quem já viu não vê a versão nova sozinho;
 * ligado: aparece uma vez na próxima visita). Conteúdo igual ao vigente não publica.
 */
export declare function GuidePublishDialog({ open, onOpenChange, detail, content, onPublished }: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    detail: GuideDetailDto;
    content: () => GuideContent;
    onPublished: () => void;
}): import("react").JSX.Element;
/**
 * Editor do guia, com o MESMO schema da API: título e passos (adicionar, remover e reordenar), com os campos de cada
 * passo do app. O rascunho fica no servidor (Salvar rascunho); Desfazer volta para a vigente; Publicar gera a versão
 * nova (o conteúdo do formulário). Prévia (quando o app oferece) abre a tela real com os realces.
 */
export declare function GuideEditor({ detail }: {
    detail: GuideDetailDto;
}): import("react").JSX.Element;
