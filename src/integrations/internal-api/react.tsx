"use client"

import type { ComponentType } from "react"
import { defineIntegrationClient, type IntegrationClientAdapter, type IntegrationEditorFormProps } from "../../react/adapter"
import { INTERNAL_API_ID } from "./index"

/** Editor padrão da API interna; `cards`: o card de tokens de sistema do app (abaixo da documentação). */
export function internalApiClient(options: { cards?: ComponentType<IntegrationEditorFormProps> } = {}): IntegrationClientAdapter {
    return defineIntegrationClient({ id: INTERNAL_API_ID, cards: options.cards })
}
