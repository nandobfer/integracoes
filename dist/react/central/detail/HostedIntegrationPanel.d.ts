import { type IntegrationId } from "../../../index";
export interface HostedIntegrationPanelProps {
    /** Integração hospedada (ex.: `fx_ptax` como aba de "Provedores de IA"). */
    id: IntegrationId;
    /** Avisa a página de que há alterações não salvas (trocar de aba pede descarte). */
    onDirtyChange?: (dirty: boolean) => void;
}
/** Mesma estrutura do painel carregado: card de resumo, card de campos e rodapé. */
export declare function HostedIntegrationPanelSkeleton(): import("react").JSX.Element;
/**
 * Editor de uma integração hospedada como aba de outra página (`hostTab` na definição): resumo com status e "Testar
 * conexão", os campos públicos e privados e o rodapé Desfazer/Salvar, com as mesmas regras da página da integração
 * (`useIntegrationDraft`). Enquanto a aba está aberta, o botão de logs do título da página mostra os logs desta
 * integração. Tem `<form>` próprio: não monte dentro de outro formulário.
 */
export declare function HostedIntegrationPanel({ id, onDirtyChange }: HostedIntegrationPanelProps): import("react").JSX.Element;
