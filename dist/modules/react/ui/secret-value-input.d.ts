import * as React from 'react';

/** Ação sobre um valor secreto: gravar um valor novo ou limpar (ausente = manter o salvo). */
type SecretValueAction = {
    action: "set";
    value: string;
} | {
    action: "clear";
};
interface SecretValueInputProps {
    id: string;
    /** Nome do campo, usado no placeholder ("Novo valor para senha"). */
    label: string;
    /** Já existe um valor salvo (que nunca volta ao navegador). */
    configured: boolean;
    /** Situação exibida sem edição (ex.: "Configurado", "Não configurado"). */
    statusLabel: string;
    action: SecretValueAction | undefined;
    onChange: (action: SecretValueAction | undefined) => void;
    disabled?: boolean;
    /** Motivo que bloqueia definir/substituir (ex.: chave de criptografia ausente). */
    editBlockedReason?: string | null;
    /** Oferece "Limpar" quando há valor salvo (padrão: sim). */
    allowClear?: boolean;
    /** Começa já no campo de digitação (ex.: linha nova). */
    initiallyEditing?: boolean;
    /** Valor de várias linhas (ex.: chave privada): textarea com os caracteres mascarados. */
    multiline?: boolean;
}
/**
 * Campo secreto somente-escrita: o valor salvo nunca é exibido. Só dá para substituir (valor novo)
 * ou limpar; "Desfazer" volta a manter o atual. Usado nos campos privados das integrações e nos
 * headers/variáveis dos MCPs do Agente Opex.
 */
declare function SecretValueInput({ id, label, configured, statusLabel, action, onChange, disabled, editBlockedReason, allowClear, initiallyEditing, multiline }: SecretValueInputProps): React.JSX.Element;

export { type SecretValueAction, SecretValueInput };
