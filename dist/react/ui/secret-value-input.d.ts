/** Ação sobre um valor secreto: gravar um valor novo ou limpar (ausente = manter o salvo). */
export type SecretValueAction = {
    action: "set";
    value: string;
} | {
    action: "clear";
};
interface SecretValueInputProps {
    id: string;
    /** Nome do campo, usado no placeholder ("Novo valor para senha"). */
    label: string;
    /** Já existe um valor salvo (que só volta ao navegador pelo "Visualizar"). */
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
    /**
     * Busca o valor salvo em texto claro (botão "Visualizar", só para quem pode editar). Sem ele, o botão não
     * aparece. O valor vive só no estado do campo: sai ao ocultar, ao entrar em edição e ao sair da tela.
     */
    onReveal?: () => Promise<string>;
}
/**
 * Campo secreto: o valor salvo fica mascarado. Clicar em qualquer ponto do campo (ou Enter/Espaço com ele em foco)
 * abre a edição (valor novo, sem mostrar o antigo) — não há botão de editar à parte. Com a edição bloqueada, o próprio
 * campo explica o motivo (dica e `aria-disabled`); "Limpar" remove e "Desfazer" volta a manter o atual. Com `onReveal`, o olho mostra e oculta o
 * valor salvo. Usado nos campos privados das integrações e nos headers/variáveis dos MCPs do Agente Opex.
 */
export declare function SecretValueInput({ id, label, configured, statusLabel, action, onChange, disabled, editBlockedReason, allowClear, initiallyEditing, multiline, onReveal, }: SecretValueInputProps): import("react").JSX.Element;
export {};
