import * as React from 'react';
import { Dispatch, SetStateAction } from 'react';
import { Draft } from './draft.js';
import '../../../../fields-PhumHk9B.js';
import '../../../../crons-C8xbExL1.js';
import '../../../../schedule-nqa7kdJS.js';
import '../../../../schemas-DqR1QC9L.js';
import 'zod';
import '../../../../dto-Cl-HaLTZ.js';
import '../../../../definition-ELfpJZ_a.js';
import '../../../../log-format-0j9xpxM5.js';
import '../../ui/form-grid.js';

interface GeneralCardProps {
    draft: Draft;
    setDraft: Dispatch<SetStateAction<Draft>>;
    readOnly?: boolean;
}
/** Card "Geral": ambiente e modo debug. */
declare function GeneralCard({ draft, setDraft, readOnly }: GeneralCardProps): React.JSX.Element;

export { GeneralCard };
