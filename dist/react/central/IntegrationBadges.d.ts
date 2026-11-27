import { type IntegrationEnvironment } from "../../index";
import type { IntegrationHealthDto } from "../../core/dto";
export declare const CHECKING_LABEL = "Verificando conex\u00E3o...";
export declare function IntegrationStatusDot({ health }: {
    health: IntegrationHealthDto;
}): import("react").JSX.Element;
export declare function EnvironmentBadge({ environment }: {
    environment: IntegrationEnvironment;
}): import("react").JSX.Element;
