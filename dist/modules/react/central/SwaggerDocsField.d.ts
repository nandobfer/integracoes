import * as React from 'react';

interface SwaggerDocsFieldProps {
    value: string;
    onChange: (value: string) => void;
    savedUrl: string | null;
    /** Há alterações não salvas no formulário. */
    dirty: boolean;
    canExplore: boolean;
    disabled?: boolean;
    /** Documentação servida pelo próprio app: URL automática, somente leitura. */
    managed?: boolean;
    onExplore: () => void;
}
declare const MANAGED_SWAGGER_DESCRIPTION = "Gerada e servida pelo pr\u00F3prio app a partir do c\u00F3digo; n\u00E3o pode ser alterada. Entregue a terceiros a p\u00E1gina /api/docs.";
/** Motivo de o botão Explorar estar desabilitado, ou `null` quando pode explorar. */
declare function exploreBlockedReason({ savedUrl, dirty, canExplore, }: Pick<SwaggerDocsFieldProps, "savedUrl" | "dirty" | "canExplore">): string | null;
/** Campo "Documentação Swagger (OpenAPI)" com o botão Explorar. */
declare function SwaggerDocsField({ value, onChange, savedUrl, dirty, canExplore, disabled, managed, onExplore }: SwaggerDocsFieldProps): React.JSX.Element;

export { MANAGED_SWAGGER_DESCRIPTION, SwaggerDocsField, exploreBlockedReason };
