import * as React from 'react';
import { P as PublicFieldDef, a as PublicFieldValue } from '../../../fields-PhumHk9B.js';
import '../../../crons-C8xbExL1.js';
import '../../../schedule-nqa7kdJS.js';

interface PublicFieldProps {
    field: PublicFieldDef;
    value: PublicFieldValue | "";
    onChange: (value: PublicFieldValue | "") => void;
    disabled?: boolean;
}
/** Campo público do formulário de integração, desenhado conforme o `kind` do catálogo. */
declare function PublicField({ field, value, onChange, disabled }: PublicFieldProps): React.JSX.Element;

export { PublicField };
