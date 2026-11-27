import * as React from 'react';
import { O as OpencodeGoUsageDto } from '../../../../../../../go-types-CQ_27mpp.js';
import '../../../../../../../types-DZhR78Dj.js';

/** Trecho final da linha de status do cabeçalho: limite atingido, data em que o ritmo atual atinge o teto ou o % previsto. */
declare function usageStatusLine(data: {
    limitReached: boolean;
    forecast: {
        crossesAt: string | null;
        projectedPercent: number | null;
    } | null;
}): {
    text: string;
    tone: "warning" | "destructive" | "muted";
} | null;

/** Dica do "Renova em": data e hora e, na soma de assinaturas com ciclos diferentes, de qual chave é o ciclo (OPE-180). */
declare function goRenewalTitle(data: OpencodeGoUsageDto): string | undefined;
/** Cabeçalho da assinatura OpenCode Go (componente compartilhado) com o gasto real do ciclo discreto à direita. */
declare function GoUsageHeader({ data }: {
    data: OpencodeGoUsageDto;
}): React.JSX.Element;

export { GoUsageHeader, goRenewalTitle, usageStatusLine as goStatusLine };
