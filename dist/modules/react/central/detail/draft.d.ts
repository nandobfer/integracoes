import { I as IntegrationEnvironment, a as PublicFieldValue, P as PublicFieldDef } from '../../../../fields-PhumHk9B.js';
import { S as SecretAction, I as IntegrationUpdateInput } from '../../../../schemas-DqR1QC9L.js';
import { I as IntegrationDetailDto } from '../../../../dto-Cl-HaLTZ.js';
export { FORM_GRID_WIDE as FIELD_GRID } from '../../ui/form-grid.js';
import '../../../../crons-C8xbExL1.js';
import '../../../../schedule-nqa7kdJS.js';
import 'zod';
import '../../../../definition-ELfpJZ_a.js';
import '../../../../log-format-0j9xpxM5.js';

type PublicDraft = Record<string, PublicFieldValue | "">;
interface Draft {
    environment: IntegrationEnvironment;
    debugMode: boolean;
    swaggerUrl: string;
    publicValues: PublicDraft;
    secrets: Record<string, SecretAction | undefined>;
}
declare function draftFrom(detail: IntegrationDetailDto): Draft;
/** Diferença entre o rascunho e o salvo, no formato do PATCH. Número vazio vira ausente. */
declare function buildIntegrationPatch(fields: readonly PublicFieldDef[], detail: IntegrationDetailDto, draft: Draft): IntegrationUpdateInput;
declare const cardMotion: {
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

export { type Draft, type PublicDraft, buildIntegrationPatch, cardMotion, draftFrom };
