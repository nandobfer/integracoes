/**
 * Modelos Mongoose da central, carregados sob demanda (o `mongoose` só entra quando o servidor usa o
 * banco) e uma vez só: chamadas concorrentes dividem o mesmo import.
 */
let loading = null;
export function coreModels() {
    loading ??= import("../mongoose/core-models.js").catch((error) => {
        loading = null;
        throw error;
    });
    return loading;
}
