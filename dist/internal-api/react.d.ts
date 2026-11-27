import { ComponentType } from 'react';
import { IntegrationEditorFormProps, IntegrationClientAdapter } from '../modules/react/adapter.js';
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

/** Editor padrão da API interna; `cards`: o card de tokens de sistema do app (abaixo da documentação). */
declare function internalApiClient(options?: {
    cards?: ComponentType<IntegrationEditorFormProps>;
}): IntegrationClientAdapter;

export { internalApiClient };
