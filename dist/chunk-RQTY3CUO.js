"use client";
import {
  Input
} from "./chunk-HS5OVUCC.js";

// src/integrations/ia/features/ai/components/TemperatureInput.tsx
import { jsx } from "react/jsx-runtime";
var temperatureFromText = (text) => text.trim() === "" ? null : Number(text);
function TemperatureInput({ id, value, onChange, disabled, ...rest }) {
  return /* @__PURE__ */ jsx(Input, { id, type: "number", step: "0.1", min: 0, max: 2, placeholder: "Padr\xE3o do modelo", value: value ?? "", disabled, "aria-invalid": rest["aria-invalid"], onChange: (event) => onChange(temperatureFromText(event.target.value)) });
}

export {
  temperatureFromText,
  TemperatureInput
};
