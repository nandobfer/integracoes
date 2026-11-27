/** Ponte dos testes portados do Opex: `@/lib/pusher/channels`. */
export const appChannel = () => "private-app"
export async function publishAppEvent(_event: string, _payload: Record<string, unknown>): Promise<void> {}
