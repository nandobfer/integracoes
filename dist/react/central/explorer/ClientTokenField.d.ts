/**
 * Token informado no explorador quando o adaptador não injeta credencial (API interna): vai como
 * `Authorization: Bearer …` só nas chamadas desta tela e nunca é salvo.
 */
export declare function ClientTokenField({ value, onChange }: {
    value: string;
    onChange: (value: string) => void;
}): import("react").JSX.Element;
