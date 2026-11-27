/** Ponte dos testes portados do Opex: `@/lib/pusher/client` (realtime do navegador). */
const channel = { bind: () => undefined, unbind: () => undefined }
export const isPusherClientAvailable = () => false
export const acquireChannel = (_name: string) => channel
export const releaseChannel = (_name: string) => undefined
