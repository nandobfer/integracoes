"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { Controller } from "react-hook-form";
import { Input } from "./input.js";
/**
 * Campo numérico do react-hook-form (só o `<Input>`; rótulo e erro ficam no `Field` de quem usa): vazio
 * vira `null` (`nullable`, ex.: "sem limite") ou `NaN` (obrigatório: a validação acusa).
 */
export function FormNumberInput({ control, name, id, nullable, step = 1, min, max, placeholder }) {
    return (_jsx(Controller, { control: control, name: name, render: ({ field }) => {
            const value = field.value;
            return (_jsx(Input, { id: id, type: "number", step: step, min: min, max: max, placeholder: placeholder, value: value === null || value === undefined || Number.isNaN(value) ? "" : value, onChange: (event) => {
                    const raw = event.target.value.trim();
                    field.onChange(raw === "" ? (nullable ? null : Number.NaN) : Number(raw));
                } }));
        } }));
}
