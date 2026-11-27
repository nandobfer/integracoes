interface TemperatureInputProps {
    id: string;
    value: number | null | undefined;
    onChange: (value: number | null) => void;
    disabled?: boolean;
    "aria-invalid"?: boolean;
}
/** Converte o texto do campo: vazio vira `null` (padrão do modelo). */
export declare const temperatureFromText: (text: string) => number | null;
/** Campo de temperatura das telas de IA: 0 a 2, passo 0,1; vazio = padrão do modelo (`null`). */
export declare function TemperatureInput({ id, value, onChange, disabled, ...rest }: TemperatureInputProps): import("react").JSX.Element;
export {};
