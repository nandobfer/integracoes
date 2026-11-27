import * as React from 'react';
import { ReactNode } from 'react';
import { U as UsageHeaderView } from '../../../../../../types-DZhR78Dj.js';

/**
 * Cabeçalho no desenho do Console do OpenCode Go: o % do mês grande e, abaixo, "<rótulo> · Renova em 5 dez · No
 * ritmo atual, atinge o limite em 1 dez" (trecho final em âmbar). O valor em US$ (`aside`) fica discreto à direita.
 */
declare function SubscriptionUsageHeader({ view, label, renewalTitle, aside }: {
    view: UsageHeaderView;
    label: string;
    renewalTitle?: string;
    aside?: ReactNode;
}): React.JSX.Element;

export { SubscriptionUsageHeader };
