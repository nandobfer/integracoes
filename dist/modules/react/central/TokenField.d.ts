import * as React from 'react';
import { P as PublicFieldDef } from '../../../fields-PhumHk9B.js';
import '../../../crons-C8xbExL1.js';
import '../../../schedule-nqa7kdJS.js';

/** 32 bytes aleatórios em hexadecimal (64 caracteres) — mesmo formato de `openssl rand -hex 32`. */
declare function generateApiToken(): string;
interface TokenFieldProps {
    field: PublicFieldDef;
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
    /** Token atualmente salvo — gerar um novo exige confirmação só quando ele existe. */
    hasSavedValue: boolean;
}
/**
 * Token visível (entregue a clientes) com ações Copiar e Gerar novo token. O novo token só
 * passa a valer ao salvar o formulário.
 */
declare function TokenField({ field, value, onChange, disabled, hasSavedValue }: TokenFieldProps): React.JSX.Element;

export { TokenField, generateApiToken };
