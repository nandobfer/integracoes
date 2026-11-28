import { describe, expect, it } from 'vitest'
import { integrationSource } from '@nandobfer/integracoes'
import { gotenbergIntegration, gotenbergUrlTtlMinutes } from '@nandobfer/integracoes/modules/integrations/gotenberg/index'

/** Integração Gotenberg (PDF): definição publicada pela biblioteca e regra da validade das URLs. */

describe('gotenbergIntegration', () => {
  it('sai da biblioteca com o contrato da integração (id, campos, limites, sem segredos)', () => {
    const def = gotenbergIntegration()
    expect(def.id).toBe('gotenberg')
    expect(integrationSource(def)).toBe('library')
    expect(def.streamsDebugOverPusher).toBe(true)
    expect(def.secretFields).toEqual([])
    expect(def.publicFields.map((field) => [field.key, field.defaultValue, field.min, field.max])).toEqual([
      ['url', undefined, undefined, undefined],
      ['timeoutSeconds', 30, 5, 120],
      ['urlTtlMinutes', 15, 1, 1440],
      ['urlTtlMaxMinutes', 60, 1, 10_080],
    ])
    expect(def.publicFields[0]).toMatchObject({ kind: 'url', required: true })
    expect(def.publicFields.every((field) => !field.env)).toBe(true)
  })

  it('aceita os textos do consumidor sem mudar os campos', () => {
    const def = gotenbergIntegration({ description: 'Documentos do app', urlDescription: 'Rede interna', urlPlaceholder: 'http://pdf:3000' })
    expect(def.description).toBe('Documentos do app')
    expect(def.publicFields[0]).toMatchObject({ description: 'Rede interna', placeholder: 'http://pdf:3000' })
    expect(def.publicFields).toHaveLength(4)
  })
})

describe('gotenbergUrlTtlMinutes', () => {
  it('usa a padrão sem pedido e limita o pedido à máxima', () => {
    expect(gotenbergUrlTtlMinutes({ urlTtlMinutes: 15, urlTtlMaxMinutes: 60 })).toBe(15)
    expect(gotenbergUrlTtlMinutes({ urlTtlMinutes: 15, urlTtlMaxMinutes: 60 }, 500)).toBe(60)
    expect(gotenbergUrlTtlMinutes({ urlTtlMinutes: 15, urlTtlMaxMinutes: 60 }, 0)).toBe(1)
  })

  it('máxima abaixo da padrão: vale a menor das duas', () => {
    expect(gotenbergUrlTtlMinutes({ urlTtlMinutes: 30, urlTtlMaxMinutes: 10 })).toBe(10)
  })

  it('sem valores usa os padrões, e o teto do consumidor vale sobre a máxima', () => {
    expect(gotenbergUrlTtlMinutes(null)).toBe(15)
    expect(gotenbergUrlTtlMinutes({ urlTtlMaxMinutes: 10_080 }, 20_000, { hardMaxMinutes: 7 * 24 * 60 })).toBe(7 * 24 * 60)
  })
})
