import * as React from 'react';
import { A as AiCustomProviderDto } from '../../../../../../../pure-C_lUs02Y.js';

interface CustomProviderDialogProps {
    /** `null` = novo provedor; um provedor = editar nome, URL e modelos manuais. */
    target: AiCustomProviderDto | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}
/**
 * Adicionar ou editar um provedor customizado OpenAI compatible: nome, URL base (com `/v1` quando o
 * servidor usa) e modelos cadastrados à mão (para servidores sem `GET /models`), cada um com preço
 * opcional em US$ por 1M de tokens. Sem `<form>`: o diálogo é filho do formulário da página.
 */
declare function CustomProviderDialog({ target, open, onOpenChange }: CustomProviderDialogProps): React.JSX.Element;

export { CustomProviderDialog };
