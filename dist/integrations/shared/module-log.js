import { hasRuntime } from "../../server/runtime.js";
import { loggerFor } from "../../server/services.js";
const SILENT = { info: () => undefined, warn: () => undefined, error: () => undefined };
/**
 * Logger de um módulo: o da central quando ela já foi criada; senão, o injetado pelo app (leituras públicas, como a
 * página de apresentação, rodam sem carregar a central inteira). Nunca lança.
 */
export function moduleLogger(bindings, fallback) {
    if (hasRuntime())
        return loggerFor(bindings);
    const target = fallback ?? SILENT;
    const merge = (obj) => (obj && typeof obj === "object" && !(obj instanceof Error) ? { ...bindings, ...obj } : { ...bindings, msg: obj });
    return {
        info: (obj, msg) => target.info(merge(obj), msg),
        warn: (obj, msg) => target.warn(merge(obj), msg),
        error: (obj, msg) => target.error(merge(obj), msg),
    };
}
