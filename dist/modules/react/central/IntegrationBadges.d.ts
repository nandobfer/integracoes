import * as React from 'react';
import { I as IntegrationEnvironment } from '../../../fields-PhumHk9B.js';
import { b as IntegrationHealthDto } from '../../../dto-Cl-HaLTZ.js';
import '../../../crons-C8xbExL1.js';
import '../../../schedule-nqa7kdJS.js';
import '../../../definition-ELfpJZ_a.js';
import '../../../log-format-0j9xpxM5.js';

declare const CHECKING_LABEL = "Verificando conex\u00E3o...";
declare function IntegrationStatusDot({ health }: {
    health: IntegrationHealthDto;
}): React.JSX.Element;
declare function EnvironmentBadge({ environment }: {
    environment: IntegrationEnvironment;
}): React.JSX.Element;

export { CHECKING_LABEL, EnvironmentBadge, IntegrationStatusDot };
