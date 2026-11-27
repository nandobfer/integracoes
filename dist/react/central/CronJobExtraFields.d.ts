import { type CronJobConfig } from "../../index";
interface CronJobExtraFieldsProps {
    job: CronJobConfig;
    onChange: (patch: Partial<CronJobConfig>) => void;
    disabled?: boolean;
}
/** Campos próprios de algumas rotinas internas, pelas capacidades declaradas: escopo e dias sem interação. */
export declare function CronJobExtraFields({ job, onChange, disabled }: CronJobExtraFieldsProps): import("react").JSX.Element;
/** Limita os dias à faixa aceita (vazio ou inválido = mínimo). */
export declare function clampRetentionDays(text: string): number;
export {};
