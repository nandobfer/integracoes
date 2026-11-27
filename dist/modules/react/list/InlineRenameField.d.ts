import * as React from 'react';
import { z } from 'zod';

interface InlineRenameFieldProps {
    defaultValue: string;
    /** Rótulo acessível do campo (ex.: "Nome da conta"). */
    label: string;
    /** Regra do nome: o mesmo schema Zod da API (ex.: `renameAiApiKeySchema.shape.name`). */
    schema: z.ZodType<string, string>;
    pending: boolean;
    /** Grava; `true` fecha o campo. */
    onSave: (value: string) => Promise<boolean>;
    onCancel: () => void;
}
/**
 * Renomear um item em linha. Enter salva e Esc cancela; sem `<form>`, porque as telas de integração já
 * são um formulário (contas do OpenCode, chaves de API dos provedores de IA).
 */
declare function InlineRenameField({ defaultValue, label, schema, pending, onSave, onCancel }: InlineRenameFieldProps): React.JSX.Element;

export { InlineRenameField };
