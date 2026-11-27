import { I as IntegrationClientAdapter } from '../adapter-8WtV10Bi.js';
import { C as CronsExtraTab } from '../CronsEditorForm-CshK6CIb.js';
export { a as CronsEditorForm } from '../CronsEditorForm-CshK6CIb.js';
import 'react';
import 'zod';
import 'lucide-react';

/** Página da integração Crons em abas (Geral, Rotinas e as abas extras do app). */
declare function cronsClient(options?: {
    tabs?: readonly CronsExtraTab[];
}): IntegrationClientAdapter;

export { CronsExtraTab, cronsClient };
