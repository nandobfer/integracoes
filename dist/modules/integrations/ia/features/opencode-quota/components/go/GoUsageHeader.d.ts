import type { OpencodeGoUsageDto } from "../../go-types";
export { usageStatusLine as goStatusLine } from "../../../subscription-usage/cycle-logic";
/** Dica do "Renova em": data e hora e, na soma de assinaturas com ciclos diferentes, de qual chave é o ciclo (OPE-180). */
export declare function goRenewalTitle(data: OpencodeGoUsageDto): string | undefined;
/** Cabeçalho da assinatura OpenCode Go (componente compartilhado) com o gasto real do ciclo discreto à direita. */
export declare function GoUsageHeader({ data }: {
    data: OpencodeGoUsageDto;
}): import("react").JSX.Element;
