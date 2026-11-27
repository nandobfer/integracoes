/**
 * Modelos Mongoose da central, carregados sob demanda (o `mongoose` só entra quando o servidor usa o
 * banco) e uma vez só: chamadas concorrentes dividem o mesmo import.
 */
let loading: Promise<typeof import("../mongoose/core-models")> | null = null

export function coreModels(): Promise<typeof import("../mongoose/core-models")> {
    loading ??= import("../mongoose/core-models").catch((error: unknown) => {
        loading = null
        throw error
    })
    return loading
}
