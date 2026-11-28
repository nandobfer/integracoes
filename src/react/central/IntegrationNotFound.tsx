"use client"

import { useIntegrationsContext } from "../provider"

/** Integração inexistente ou sem acesso: a 404 do app (`slots.notFound`) ou a mensagem padrão. */
export function IntegrationNotFound() {
    const { slots } = useIntegrationsContext()
    if (slots.notFound) return <>{slots.notFound}</>
    return <p className="rounded-lg border border-destructive p-6 text-destructive">Integração não encontrada ou sem acesso.</p>
}
