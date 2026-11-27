"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { Card, CardContent } from "../ui/card.js";
export const CadastroTableCard = ({ children }) => {
    return (_jsx(Card, { children: _jsx(CardContent, { className: "pt-6", children: children }) }));
};
