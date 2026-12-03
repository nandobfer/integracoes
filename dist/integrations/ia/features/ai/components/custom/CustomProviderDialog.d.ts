import { type AiCustomProviderDto } from "../../../../custom/pure";
interface CustomProviderDialogProps {
    /** `null` = novo provedor; um provedor = editar nome, URL, modelos manuais e o corpo da requisição. */
    target: AiCustomProviderDto | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}
/**
 * Adicionar ou editar um provedor customizado OpenAI compatible: nome, URL base (com `/v1` quando o
 * servidor usa) e modelos cadastrados à mão (para servidores sem `GET /models`), cada um com preço
 * opcional em US$ por 1M de tokens, e o corpo da requisição (identificador do usuário final e parâmetros extras). Sem
 * `<form>`: o diálogo é filho do formulário da página.
 */
export declare function CustomProviderDialog({ target, open, onOpenChange }: CustomProviderDialogProps): import("react").JSX.Element;
export {};
