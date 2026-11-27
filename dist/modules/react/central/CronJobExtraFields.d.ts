import * as React from 'react';
import { a as CronJobConfig } from '../../../crons-C8xbExL1.js';
import '../../../schedule-nqa7kdJS.js';

interface CronJobExtraFieldsProps {
    job: CronJobConfig;
    onChange: (patch: Partial<CronJobConfig>) => void;
    disabled?: boolean;
}
/** Campos próprios de algumas rotinas internas, pelas capacidades declaradas: escopo e dias sem interação. */
declare function CronJobExtraFields({ job, onChange, disabled }: CronJobExtraFieldsProps): React.JSX.Element;
/** Limita os dias à faixa aceita (vazio ou inválido = mínimo). */
declare function clampRetentionDays(text: string): number;

export { CronJobExtraFields, clampRetentionDays };
