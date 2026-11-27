import * as React from 'react';
import { Dispatch, SetStateAction } from 'react';
import { S as SecretFieldDef } from '../../../../fields-PhumHk9B.js';
import { I as IntegrationDetailDto } from '../../../../dto-Cl-HaLTZ.js';
import { Draft } from './draft.js';
import '../../../../crons-C8xbExL1.js';
import '../../../../schedule-nqa7kdJS.js';
import '../../../../definition-ELfpJZ_a.js';
import '../../../../log-format-0j9xpxM5.js';
import '../../../../schemas-DqR1QC9L.js';
import 'zod';
import '../../ui/form-grid.js';

interface SecretFieldsCardProps {
    fields: readonly SecretFieldDef[];
    data: IntegrationDetailDto;
    draft: Draft;
    setDraft: Dispatch<SetStateAction<Draft>>;
    readOnly?: boolean;
}
/** Card "Campos privados": segredos criptografados no servidor. */
declare function SecretFieldsCard({ fields, data, draft, setDraft, readOnly }: SecretFieldsCardProps): React.JSX.Element;

export { SecretFieldsCard };
