"use client";
export function defineIntegrationClient(adapter) {
    return adapter;
}
/** Acrescenta ou troca editor, cards e páginas de um adaptador existente, sem copiá-lo. */
export function extendIntegrationClient(adapter, extension) {
    return { ...adapter, ...extension, pages: [...(adapter.pages ?? []), ...(extension.pages ?? [])] };
}
