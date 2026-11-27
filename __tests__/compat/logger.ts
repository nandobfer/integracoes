/** Ponte dos testes portados do Opex: `@/lib/logger`. */
const noop = () => undefined
export const logger = { info: noop, warn: noop, error: noop, debug: noop, child: () => logger }
export const loggerFor = () => logger
export const logApiError = noop
