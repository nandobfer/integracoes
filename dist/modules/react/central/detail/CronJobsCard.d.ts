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

interface CronJobsCardProps {
    field: PublicFieldDef;
    data: IntegrationDetailDto;
    publicValues: PublicDraft;
    setPublic: (key: string, value: PublicFieldValue | "") => void;
    readOnly?: boolean;
    canRun: boolean;
    /** Rotinas de integrações desativadas: ficam fora da lista (continuam salvas). */
    hiddenJobIds?: ReadonlySet<string>;
}
/** Card das rotinas agendadas (campo `cron-jobs`). */
declare function CronJobsCard({ field, data, publicValues, setPublic, readOnly, canRun, hiddenJobIds }: CronJobsCardProps): React.JSX.Element;

export { CronJobsCard };
