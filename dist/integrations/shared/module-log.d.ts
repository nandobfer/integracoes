/** Logger mínimo que o app pode injetar nos módulos para as leituras feitas fora da central (página pública). */
export interface ModuleFallbackLogger {
    info(obj: unknown, msg?: string): void;
    warn(obj: unknown, msg?: string): void;
    error(obj: unknown, msg?: string): void;
}
/**
 * Logger de um módulo: o da central quando ela já foi criada; senão, o injetado pelo app (leituras públicas, como a
 * página de apresentação, rodam sem carregar a central inteira). Nunca lança.
 */
export declare function moduleLogger(bindings: Record<string, unknown>, fallback?: ModuleFallbackLogger): ModuleFallbackLogger;
