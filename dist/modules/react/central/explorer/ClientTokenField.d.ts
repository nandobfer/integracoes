import * as React from 'react';

/**
 * Token informado no explorador quando o adaptador não injeta credencial (API interna): vai como
 * `Authorization: Bearer …` só nas chamadas desta tela e nunca é salvo.
 */
declare function ClientTokenField({ value, onChange }: {
    value: string;
    onChange: (value: string) => void;
}): React.JSX.Element;

export { ClientTokenField };
