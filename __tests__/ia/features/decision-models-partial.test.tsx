/** @vitest-environment happy-dom */
import "../../helpers/opex-runtime"

import { cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * OPE-268 (F6): falha numa modalidade não esconde a outra — `useAiModelsByModality` mostra os modelos da que respondeu,
 * aponta a que falhou em `partialError` e tenta de novo só ela; `isError` só quando todas falharam.
 */

const api = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock('@/lib/api', async (original) => ({ ...(await original<typeof import('@/lib/api')>()), api: { get: api.get, post: vi.fn() } }))

import { useAiModelsByModality } from '@nandobfer/integracoes/modules/integrations/ia/features/ai/hooks/useAi'

const textModel = { id: 'gpt-6', name: 'GPT-6', variants: [], group: null, contextWindow: null, free: false }
const decisionModel = { id: 'gpt-6-luna', name: 'GPT-6 Luna (decisão)', variants: [], group: null, contextWindow: null, free: false, modality: 'decision' }
const ok = (data: unknown) => Promise.resolve({ data: { success: true, data } })
const fail = () => Promise.reject(Object.assign(new Error('Request failed'), { response: { status: 502, data: { success: false, error: 'Falha ao listar' } } }))

const MODALITIES = ['text', 'decision'] as const

afterEach(() => cleanup())
beforeEach(() => api.get.mockReset())

describe('useAiModelsByModality com falha parcial', () => {
  it('decisão falha: os de texto continuam na lista e a falha fica em partialError; a nova tentativa pede só a decisão', async () => {
    let decisionFails = true
    api.get.mockImplementation((path = '') => (path.includes('kind=decision') ? (decisionFails ? fail() : ok([decisionModel])) : ok([textModel])))
    const { result } = renderHook(() => useAiModelsByModality('openai', MODALITIES))
    await waitFor(() => expect(result.current.partialError).not.toBeNull())
    expect(result.current.isError).toBe(false)
    expect(result.current.data?.map((model) => model.id)).toEqual(['gpt-6'])
    expect(result.current.partialError?.modality).toBe('decision')

    decisionFails = false
    api.get.mockClear()
    await result.current.retryFailed()
    await waitFor(() => expect(result.current.partialError).toBeNull())
    expect(api.get.mock.calls.map(([path]) => path)).toEqual(['/ai/providers/openai/models?kind=decision'])
    expect(result.current.data?.map((model) => `${model.modality ?? 'text'}:${model.id}`)).toEqual(['text:gpt-6', 'decision:gpt-6-luna'])
  })

  it('texto falha: os de decisão continuam na lista', async () => {
    api.get.mockImplementation((path = '') => (!path ? ok([]) : path.includes('kind=decision') ? ok([decisionModel]) : fail()))
    const { result } = renderHook(() => useAiModelsByModality('openai', MODALITIES))
    await waitFor(() => expect(result.current.partialError).not.toBeNull())
    expect(result.current.isError).toBe(false)
    expect(result.current.partialError?.modality).toBe('text')
    expect(result.current.data?.map((model) => model.id)).toEqual(['gpt-6-luna'])
  })

  it('as duas falham: isError, sem lista e sem falha parcial', async () => {
    api.get.mockImplementation((path = '') => (path ? fail() : ok([])))
    const { result } = renderHook(() => useAiModelsByModality('openai', MODALITIES))
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.data).toBeUndefined()
    expect(result.current.partialError).toBeNull()
  })
})
