import { hasRuntime } from "../../server/runtime"
import { loggerFor, type ScopedLogger } from "../../server/services"

/** Logger mínimo que o app pode injetar nos módulos para as leituras feitas fora da central (página pública). */
export interface ModuleFallbackLogger {
    info(obj: unknown, msg?: string): void
    warn(obj: unknown, msg?: string): void
    error(obj: unknown, msg?: string): void
}

const SILENT: ModuleFallbackLogger = { info: () => undefined, warn: () => undefined, error: () => undefined }

/**
 * Logger de um módulo: o da central quando ela já foi criada; senão, o injetado pelo app (leituras públicas, como a
 * página de apresentação, rodam sem carregar a central inteira). Nunca lança.
 */
export function moduleLogger(bindings: Record<string, unknown>, fallback?: ModuleFallbackLogger): ModuleFallbackLogger {
    if (hasRuntime()) return loggerFor(bindings) as ScopedLogger
    const target = fallback ?? SILENT
    const merge = (obj: unknown) => (obj && typeof obj === "object" && !(obj instanceof Error) ? { ...bindings, ...(obj as Record<string, unknown>) } : { ...bindings, msg: obj })
    return {
        info: (obj, msg) => target.info(merge(obj), msg),
        warn: (obj, msg) => target.warn(merge(obj), msg),
        error: (obj, msg) => target.error(merge(obj), msg),
    }
}
