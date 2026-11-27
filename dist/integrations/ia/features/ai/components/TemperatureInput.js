"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { Input } from "../../../../../react/ui/input.js";
/** Converte o texto do campo: vazio vira `null` (padrão do modelo). */
export const temperatureFromText = (text) => (text.trim() === "" ? null : Number(text));
/** Campo de temperatura das telas de IA: 0 a 2, passo 0,1; vazio = padrão do modelo (`null`). */
export function TemperatureInput({ id, value, onChange, disabled, ...rest }) {
    return _jsx(Input, { id: id, type: "number", step: "0.1", min: 0, max: 2, placeholder: "Padr\u00E3o do modelo", value: value ?? "", disabled: disabled, "aria-invalid": rest["aria-invalid"], onChange: (event) => onChange(temperatureFromText(event.target.value)) });
}
