import { IntegrationClientAdapter } from '../modules/react/adapter.js';
import { CronsExtraTab } from '../modules/react/central/detail/CronsEditorForm.js';
export { CronsEditorForm } from '../modules/react/central/detail/CronsEditorForm.js';
import 'react';
import '../definition-ELfpJZ_a.js';
import '../crons-C8xbExL1.js';
import '../schedule-nqa7kdJS.js';
import '../fields-PhumHk9B.js';
import '../dto-Cl-HaLTZ.js';
import '../log-format-0j9xpxM5.js';
import '../modules/react/central/detail/draft.js';
import '../schemas-DqR1QC9L.js';
import 'zod';
import '../modules/react/ui/form-grid.js';
import 'lucide-react';

/** Página da integração Crons em abas (Geral, Rotinas e as abas extras do app). */
declare function cronsClient(options?: {
    tabs?: readonly CronsExtraTab[];
}): IntegrationClientAdapter;

export { CronsExtraTab, cronsClient };
