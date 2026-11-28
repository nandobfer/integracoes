import { type IntegrationSource } from "../../index";
import type { IntegrationHealthDto } from "../../core/dto";
export declare const CHECKING_LABEL = "Verificando conex\u00E3o...";
export declare function IntegrationStatusDot({ health }: {
    health: IntegrationHealthDto;
}): import("react").JSX.Element;
/** Origem do adaptador da integração: "Biblioteca" (publicado na lib) ou "Próprio" (só do app). */
export declare function SourceBadge({ source }: {
    source: IntegrationSource;
}): import("react").JSX.Element;
