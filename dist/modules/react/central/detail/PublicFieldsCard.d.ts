import * as React from 'react';
import { P as PublicFieldDef, a as PublicFieldValue } from '../../../../fields-PhumHk9B.js';
import { I as IntegrationDetailDto } from '../../../../dto-Cl-HaLTZ.js';
import { PublicDraft } from './draft.js';
import '../../../../crons-C8xbExL1.js';
import '../../../../schedule-nqa7kdJS.js';
import '../../../../definition-ELfpJZ_a.js';
import '../../../../log-format-0j9xpxM5.js';
import '../../../../schemas-DqR1QC9L.js';
import 'zod';
import '../../ui/form-grid.js';

interface PublicFieldsCardProps {
    fields: readonly PublicFieldDef[];
    data: IntegrationDetailDto;
    publicValues: PublicDraft;
    setPublic: (key: string, value: PublicFieldValue | "") => void;
    readOnly?: boolean;
}
/**
 * Card "Campos públicos": campos em texto simples (tokens com campo próprio). Campos com
 * `visibleWhen` só aparecem quando a condição vale no rascunho; o valor escondido é preservado.
 */
declare function PublicFieldsCard({ fields, data, publicValues, setPublic, readOnly }: PublicFieldsCardProps): React.JSX.Element;

export { PublicFieldsCard };
