"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { cn } from "../lib/utils.js";
import { useIntegrationIcons } from "../provider.js";
const IMAGE_SOURCE = /^(https?:\/\/|\/|data:image\/)/;
/**
 * Ícone declarado pela integração (`IntegrationDefinition.icon`): o componente registrado no provider com esse nome
 * ou a imagem da URL. Sem ícone (ou nome não registrado), não renderiza nada.
 */
export function IntegrationIcon({ icon, className }) {
    const icons = useIntegrationIcons();
    if (!icon)
        return null;
    const Icon = icons[icon];
    if (Icon)
        return _jsx(Icon, { className: cn("h-4 w-4 shrink-0 text-muted-foreground", className), "aria-hidden": true });
    if (IMAGE_SOURCE.test(icon)) {
        // Ícone externo de tamanho fixo: a biblioteca não depende do next/image.
        return _jsx("img", { src: icon, alt: "", "aria-hidden": true, className: cn("h-4 w-4 shrink-0 rounded-sm object-contain", className) });
    }
    return null;
}
