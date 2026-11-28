import { type IntegrationClientAdapter } from "../../react/adapter";
import { type ExaUsage } from "./index";
/** "Onde é usado" na integração Exa.ai: quem o app informou que usa o motor, com o atalho para a configuração. */
export declare function ExaUsageCard({ usages }: {
    usages: readonly ExaUsage[];
}): import("react").JSX.Element | null;
/** Adaptador de cliente: o card "Onde é usado" no editor padrão, com os usos informados pelo app. */
export declare function exaClient(options?: {
    usages?: readonly ExaUsage[];
}): IntegrationClientAdapter;
