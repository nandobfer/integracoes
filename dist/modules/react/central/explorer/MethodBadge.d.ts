import type { HttpMethod } from "../../../core/openapi/types";
export declare function MethodBadge({ method, className }: {
    method: HttpMethod;
    className?: string;
}): import("react").JSX.Element;
/** Cor do status HTTP da resposta. */
export declare function statusTone(status: number): string;
