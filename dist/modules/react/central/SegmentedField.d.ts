import * as React from 'react';
import { P as PublicFieldDef } from '../../../fields-PhumHk9B.js';
import '../../../crons-C8xbExL1.js';
import '../../../schedule-nqa7kdJS.js';

interface SegmentedFieldProps {
    field: PublicFieldDef;
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
}
/**
 * Campo `segmented`: opções em botões lado a lado (grupo de rádio acessível). O destaque da
 * opção ativa entra com fade/escala — sem `layoutId`, que já deixou esta página em branco.
 */
declare function SegmentedField({ field, value, onChange, disabled }: SegmentedFieldProps): React.JSX.Element;

export { SegmentedField };
