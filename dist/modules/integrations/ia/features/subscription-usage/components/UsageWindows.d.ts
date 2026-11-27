import type { UsageMeterDto } from "../types";
/** As janelas da assinatura (5h, semanal, mensal): % com uma casa e o tempo até o reset (`UsageBar`). */
export declare function UsageWindows({ meters, now, subject }: {
    meters: readonly UsageMeterDto[];
    now: number; /** Nome da assinatura no rótulo acessível. */
    subject: string;
}): import("react").JSX.Element;
