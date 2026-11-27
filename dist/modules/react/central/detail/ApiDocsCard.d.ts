import * as React from 'react';
import { Dispatch, SetStateAction } from 'react';
import { I as IntegrationDetailDto } from '../../../../dto-Cl-HaLTZ.js';
import { Draft } from './draft.js';
import '../../../../definition-ELfpJZ_a.js';
import '../../../../crons-C8xbExL1.js';
import '../../../../schedule-nqa7kdJS.js';
import '../../../../fields-PhumHk9B.js';
import '../../../../log-format-0j9xpxM5.js';
import '../../../../schemas-DqR1QC9L.js';
import 'zod';
import '../../ui/form-grid.js';

interface ApiDocsCardProps {
    data: IntegrationDetailDto;
    draft: Draft;
    setDraft: Dispatch<SetStateAction<Draft>>;
    dirty: boolean;
    readOnly?: boolean;
    onExplore: () => void;
}
/** Card "Documentação da API": URL do Swagger e entrada para o explorador. */
declare function ApiDocsCard({ data, draft, setDraft, dirty, readOnly, onExplore }: ApiDocsCardProps): React.JSX.Element;

export { ApiDocsCard };
