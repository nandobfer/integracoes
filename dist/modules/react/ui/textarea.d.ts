import * as React from 'react';

interface TextareaProps extends React.ComponentProps<"textarea"> {
    /** Repassado ao `Textarea` do app quando ele troca a peça (ex.: `false` desliga o modo Vim do Opex). */
    vim?: boolean;
}
/** Texto longo. O app pode trocar a peça inteira pelo `ui.Textarea` do `IntegrationsProvider`. */
declare const Textarea: React.ForwardRefExoticComponent<Omit<TextareaProps, "ref"> & React.RefAttributes<HTMLTextAreaElement>>;

export { Textarea, type TextareaProps };
