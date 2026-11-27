import * as React from 'react';
import { a as IntegrationId } from '../../../definition-ELfpJZ_a.js';
import { c as IntegrationTestEvent } from '../../../dto-Cl-HaLTZ.js';
import '../../../crons-C8xbExL1.js';
import '../../../schedule-nqa7kdJS.js';
import '../../../fields-PhumHk9B.js';
import '../../../log-format-0j9xpxM5.js';

interface IntegrationTestDialogProps {
    integrationId: IntegrationId | null;
    onOpenChange: (open: boolean) => void;
}
/** Linha de terminal para um evento do stream do teste. */
declare function formatTestEvent(integrationId: IntegrationId, event: IntegrationTestEvent, name?: string): string;
declare function IntegrationTestDialog({ integrationId, onOpenChange }: IntegrationTestDialogProps): React.JSX.Element;

export { IntegrationTestDialog, formatTestEvent };
