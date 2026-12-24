/** @vitest-environment happy-dom */
import { StrictMode } from 'react'
import { render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineTelemetryCatalog } from '@nandobfer/integracoes/telemetria'
import type { TelemetryClient } from '@nandobfer/integracoes/telemetria/browser'
import { TelemetryProvider, useTelemetry, useTelemetryClient } from '@nandobfer/integracoes/telemetria/react'

/** Provider: aplica o interruptor sem remontar e envia o que sobrou ao sair. */

const catalog = defineTelemetryCatalog([{ name: 'app.open', feature: 'app', side: 'browser', label: 'Abrir' }])
const fetchMock = vi.fn(async () => new Response(JSON.stringify({ enabled: true, sampleRate: 1, accepted: 1 })))
let client: TelemetryClient

function Child() {
  client = useTelemetry()
  return null
}
function App({ enabled }: { enabled: boolean }) {
  const own = useTelemetryClient({ catalog, endpoint: '/api/telemetry', enabled, sampleRate: 1, fetch: fetchMock as unknown as typeof fetch })
  return (
    <TelemetryProvider client={own}>
      <Child />
    </TelemetryProvider>
  )
}

beforeEach(() => fetchMock.mockClear())
afterEach(() => vi.restoreAllMocks())

describe('TelemetryProvider', () => {
  it('liga e desliga o mesmo cliente e descarrega a fila ao desmontar', async () => {
    const view = render(<App enabled={false} />)
    const first = client
    client.start('app.open').ok()
    expect(client.stats().queued).toBe(0)
    view.rerender(<App enabled />)
    expect(client).toBe(first)
    client.start('app.open').ok()
    expect(client.stats().queued).toBe(1)
    view.unmount()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('em StrictMode não duplica o envio; fora do provider, nada acontece', () => {
    const view = render(<StrictMode><App enabled /></StrictMode>)
    client.start('app.open').ok()
    view.unmount()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    render(<Child />)
    expect(client.settings().enabled).toBe(false)
    expect(() => client.start('app.open').ok()).not.toThrow()
  })
})
