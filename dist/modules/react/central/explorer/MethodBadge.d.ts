import * as React from 'react';
import { H as HttpMethod } from '../../../../types-Dm62VkUH.js';

declare function MethodBadge({ method, className }: {
    method: HttpMethod;
    className?: string;
}): React.JSX.Element;
/** Cor do status HTTP da resposta. */
declare function statusTone(status: number): string;

export { MethodBadge, statusTone };
