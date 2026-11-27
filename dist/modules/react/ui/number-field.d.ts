import * as React from 'react';
import { FieldValues, Control, Path } from 'react-hook-form';

/**
 * Campo numérico do react-hook-form (só o `<Input>`; rótulo e erro ficam no `Field` de quem usa): vazio
 * vira `null` (`nullable`, ex.: "sem limite") ou `NaN` (obrigatório: a validação acusa).
 */
declare function FormNumberInput<T extends FieldValues>({ control, name, id, nullable, step, min, max, placeholder }: {
    control: Control<T>;
    name: Path<T>;
    id: string;
    nullable?: boolean;
    step?: number;
    min?: number;
    max?: number;
    placeholder?: string;
}): React.JSX.Element;

export { FormNumberInput };
