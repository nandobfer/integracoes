import * as React from 'react';
import { S as SecretFieldDef } from '../../../fields-PhumHk9B.js';
import { S as SecretAction } from '../../../schemas-DqR1QC9L.js';
import { d as IntegrationSecretStateDto } from '../../../dto-Cl-HaLTZ.js';
import '../../../crons-C8xbExL1.js';
import '../../../schedule-nqa7kdJS.js';
import 'zod';
import '../../../definition-ELfpJZ_a.js';
import '../../../log-format-0j9xpxM5.js';

interface SecretFieldProps {
    field: SecretFieldDef;
    state: IntegrationSecretStateDto;
    action: SecretAction | undefined;
    onChange: (action: SecretAction | undefined) => void;
    disabled?: boolean;
    encryptionAvailable: boolean;
}
/**
 * Campo privado somente-escrita: o valor salvo nunca volta ao navegador. O administrador
 * pode apenas substituir (novo valor) ou limpar; "Desfazer" volta a manter o atual.
 */
declare function SecretField({ field, state, action, onChange, disabled, encryptionAvailable }: SecretFieldProps): React.JSX.Element;

export { SecretField };
