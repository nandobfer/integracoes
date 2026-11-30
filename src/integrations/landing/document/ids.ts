/** Ids de seções, blocos e itens da Landing Page (módulo PURO). */

export const LANDING_ID_PATTERN = /^[A-Za-z0-9_-]{2,60}$/

/** Id novo e curto (`prefixo-xxxxxxxx`), seguro para âncoras e atributos. */
export function newLandingId(prefix = "b"): string {
    const random =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? crypto.randomUUID().replace(/-/g, "").slice(0, 10)
            : Math.random().toString(36).slice(2, 12).padEnd(10, "0")
    return `${prefix}-${random}`
}
