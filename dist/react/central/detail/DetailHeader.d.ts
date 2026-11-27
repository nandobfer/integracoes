import type { IntegrationDef } from "../../../index";
import type { IntegrationDetailDto } from "../../../core/dto";
interface DetailHeaderProps {
    def: IntegrationDef;
    data: IntegrationDetailDto;
    hasAnySecret: boolean;
}
/** Cabeçalho (voltar, nome, status, última alteração, botão dos logs de debug à direita) e aviso de chave de criptografia ausente. */
export declare function DetailHeader({ def, data, hasAnySecret }: DetailHeaderProps): import("react").JSX.Element;
export {};
