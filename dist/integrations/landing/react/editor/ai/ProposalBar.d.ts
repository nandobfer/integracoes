/**
 * Barra da proposta do Designer de bloco sobre a prévia: "IA trabalhando" enquanto gera; pronta, a prévia já mostra o
 * elemento proposto e a barra oferece "Aplicar" e "Descartar". Com erro (falha, recusa ou geração interrompida), a barra
 * fica com o motivo (e a sugestão) até quem pediu escolher "Tentar de novo" (reabre o pedido no mesmo elemento) ou
 * "Fechar" — o pedido nunca some sem desfecho.
 */
export declare function ProposalBar({ onRetry }: {
    onRetry?(blockId: string, pedido: string, point: {
        x: number;
        y: number;
    }): void;
}): import("react").JSX.Element | null;
