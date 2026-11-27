import * as React from 'react';
import { a as UsageQuery } from '../../../../../../../provider-usage-BpU20hmy.js';
import 'zod';

/**
 * Consumo da assinatura OpenCode Go (OPE-167), lido do Console com a chave do filtro: % do mês, renovação,
 * as três janelas e o gráfico com a previsão. Só percentual (o medidor não é dinheiro); o único valor em
 * US$ é o gasto real do ciclo, discreto. Atualiza pelo evento da rotina; o botão relê na hora.
 */
declare function OpencodeGoSubscriptionCard({ query }: {
    query: UsageQuery | null;
}): React.JSX.Element;

export { OpencodeGoSubscriptionCard };
