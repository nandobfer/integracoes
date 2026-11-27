import type { CronJobConfig } from "../../index";
import type { CronJobStateDto } from "../../core/dto";
interface CronJobsEditorProps {
    value: CronJobConfig[];
    onChange: (value: CronJobConfig[]) => void;
    states?: CronJobStateDto[];
    disabled?: boolean;
    /** Rotinas como estão salvas: "Executar agora" roda a versão salva, então exige rotina sem alterações. */
    savedJobs?: CronJobConfig[];
    /** `integrations.crons.run`. */
    canRun?: boolean;
    /** Rotinas que não aparecem (integração dona desativada); a edição preserva as escondidas. */
    hiddenJobIds?: ReadonlySet<string>;
}
/** Motivo para "Executar agora" estar indisponível, ou `null` quando pode executar. */
export declare function runNowBlockReason(job: CronJobConfig, savedJobs: CronJobConfig[], canRun: boolean, running: boolean): string | null;
/**
 * Lista das rotinas do agendador. Rotinas HTTP chamam uma rota da própria aplicação; rotinas
 * internas (ex.: verificação de status) só têm agendamento e podem ser desativadas.
 *
 * Cada rotina nasce **recolhida** — cabeçalho com nome, "Executar agora" e o switch de status, além
 * da linha com a próxima e a última execução. Ao expandir, aparecem os campos de configuração. A
 * busca filtra a exibição sem mexer no rascunho: editar/excluir agem sobre a rotina original.
 */
export declare function CronJobsEditor({ value, onChange, states, disabled, savedJobs, canRun, hiddenJobIds }: CronJobsEditorProps): import("react").JSX.Element;
export {};
