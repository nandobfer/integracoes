import type { IntegrationDef } from "../../../index";
import { type IntegrationDetailDto } from "../../../core/dto";
interface DetailHeaderProps {
    def: IntegrationDef;
    data: IntegrationDetailDto;
    hasAnySecret: boolean;
    /** Destino e rótulo do voltar (padrão: a integração-mãe ou a lista). */
    back?: {
        href: string;
        label: string;
    };
}
/** Cabeçalho (voltar, nome, status, última alteração, botão dos logs de debug à direita) e aviso de chave de criptografia ausente. */
export declare function DetailHeader({ def, data, hasAnySecret, back: customBack }: DetailHeaderProps): import("react").JSX.Element;
export {};
