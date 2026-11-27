import type { PublicFieldDef, PublicFieldValue } from "../../../index";
import type { IntegrationDetailDto } from "../../../core/dto";
import { type PublicDraft } from "./draft";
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
export declare function CronJobsCard({ field, data, publicValues, setPublic, readOnly, canRun, hiddenJobIds }: CronJobsCardProps): import("react").JSX.Element;
export {};
