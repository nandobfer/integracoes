"use client";
import { defineIntegrationClient } from "../../react/adapter.js";
import { INTERNAL_API_ID } from "./index.js";
/** Editor padrão da API interna; `cards`: o card de tokens de sistema do app (abaixo da documentação). */
export function internalApiClient(options = {}) {
    return defineIntegrationClient({ id: INTERNAL_API_ID, cards: options.cards });
}
