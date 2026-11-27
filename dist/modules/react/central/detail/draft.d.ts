import { type IntegrationEnvironment, type PublicFieldDef, type PublicFieldValue } from "../../../index";
import type { IntegrationUpdateInput, SecretAction } from "../../../core/schemas";
import type { IntegrationDetailDto } from "../../../core/dto";
export type PublicDraft = Record<string, PublicFieldValue | "">;
export interface Draft {
    environment: IntegrationEnvironment;
    debugMode: boolean;
    swaggerUrl: string;
    publicValues: PublicDraft;
    secrets: Record<string, SecretAction | undefined>;
}
export declare function draftFrom(detail: IntegrationDetailDto): Draft;
/** Diferença entre o rascunho e o salvo, no formato do PATCH. Número vazio vira ausente. */
export declare function buildIntegrationPatch(fields: readonly PublicFieldDef[], detail: IntegrationDetailDto, draft: Draft): IntegrationUpdateInput;
export declare const cardMotion: {
    readonly initial: {
        readonly opacity: 0;
        readonly y: 12;
    };
    readonly animate: {
        readonly opacity: 1;
        readonly y: 0;
    };
    readonly transition: {
        readonly duration: 0.3;
        readonly ease: "easeOut";
    };
};
/** Grade dos formulários das integrações (ver `@/components/ui/form-grid`). */
export { FORM_GRID_WIDE as FIELD_GRID } from "../../ui/form-grid";
