import * as React from 'react';
import { b as UsageMeterDto } from '../../../../../../types-DZhR78Dj.js';

/** As janelas da assinatura (5h, semanal, mensal): % com uma casa e o tempo até o reset (`UsageBar`). */
declare function UsageWindows({ meters, now, subject }: {
    meters: readonly UsageMeterDto[];
    now: number; /** Nome da assinatura no rótulo acessível. */
    subject: string;
}): React.JSX.Element;

export { UsageWindows };
