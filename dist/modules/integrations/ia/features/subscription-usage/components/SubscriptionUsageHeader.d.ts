import type { ReactNode } from "react";
import type { UsageHeaderView } from "../types";
/**
 * Cabeçalho no desenho do Console do OpenCode Go: o % do mês grande e, abaixo, "<rótulo> · Renova em 5 dez · No
 * ritmo atual, atinge o limite em 1 dez" (trecho final em âmbar). O valor em US$ (`aside`) fica discreto à direita.
 */
export declare function SubscriptionUsageHeader({ view, label, renewalTitle, aside }: {
    view: UsageHeaderView;
    label: string;
    renewalTitle?: string;
    aside?: ReactNode;
}): import("react").JSX.Element;
