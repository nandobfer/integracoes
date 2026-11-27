import type { ComponentType } from "react";
import { type IntegrationClientAdapter, type IntegrationEditorFormProps } from "../../react/adapter";
/** Editor padrão da API interna; `cards`: o card de tokens de sistema do app (abaixo da documentação). */
export declare function internalApiClient(options?: {
    cards?: ComponentType<IntegrationEditorFormProps>;
}): IntegrationClientAdapter;
