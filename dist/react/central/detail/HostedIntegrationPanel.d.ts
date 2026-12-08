import { type IntegrationId } from "../../../index";
export interface HostedIntegrationPanelProps {
    /** Integração hospedada (ex.: `fx_ptax` como aba de "Provedores de IA"). */
    id: IntegrationId;
    /** Avisa a página de que há alterações não salvas (trocar de aba pede descarte). */
    onDirtyChange?: (dirty: boolean) => void;
    /** Avisa a página de que uma gravação está em andamento (a troca de aba espera ela terminar). */
    onPendingChange?: (pending: boolean) => void;
}
/**
 * Mesma estrutura do painel carregado: o resumo no leiaute responsivo do `CardHeaderWithActions` (o "Testar conexão"
 * desce para a própria linha em card estreito), a Documentação da API (quando a integração tem), os campos públicos e
 * o rodapé Desfazer/Salvar.
 */
export declare function HostedIntegrationPanelSkeleton({ apiDocs, fields, actions }: {
    apiDocs?: boolean;
    fields?: number;
    actions?: boolean;
}): import("react").JSX.Element;
/**
 * Editor de uma integração hospedada como aba de outra página (`hostTab` na definição): resumo com status e "Testar
 * conexão", a Documentação da API (URL do Swagger e explorador, que substitui o formulário na aba), os campos públicos
 * e privados e o rodapé Desfazer/Salvar, com as mesmas regras da página da integração (`useIntegrationDraft`).
 * Enquanto a aba está aberta, o botão de logs do título da página mostra os logs desta integração. Tem `<form>`
 * próprio: não monte dentro de outro formulário.
 */
export declare function HostedIntegrationPanel({ id, onDirtyChange, onPendingChange }: HostedIntegrationPanelProps): import("react").JSX.Element;
