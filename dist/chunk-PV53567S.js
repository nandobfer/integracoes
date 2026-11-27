"use client";
import {
  Input
} from "./chunk-HS5OVUCC.js";

// src/react/ui/number-field.tsx
import { Controller } from "react-hook-form";
import { jsx } from "react/jsx-runtime";
function FormNumberInput({ control, name, id, nullable, step = 1, min, max, placeholder }) {
  return /* @__PURE__ */ jsx(
    Controller,
    {
      control,
      name,
      render: ({ field }) => {
        const value = field.value;
        return /* @__PURE__ */ jsx(
          Input,
          {
            id,
            type: "number",
            step,
            min,
            max,
            placeholder,
            value: value === null || value === void 0 || Number.isNaN(value) ? "" : value,
            onChange: (event) => {
              const raw = event.target.value.trim();
              field.onChange(raw === "" ? nullable ? null : Number.NaN : Number(raw));
            }
          }
        );
      }
    }
  );
}

export {
  FormNumberInput
};
