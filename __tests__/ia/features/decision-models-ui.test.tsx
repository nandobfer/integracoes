/** @vitest-environment happy-dom */
import "../../helpers/opex-runtime"

import React from 'react'
import { useForm } from 'react-hook-form'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { framerMotionMock } from '../../helpers/framer-motion'

/**
 * OPE-268: modelos de decisão na interface — selo "Decisão" na página do provedor e na busca de modelos, e a escolha
 * gravando a modalidade no card "Provedor e modelo" (`modalities`). Sem a prop, o card é o de antes.
 */

const textModel = { id: 'gpt-6-luna', name: 'GPT-6 Luna', variants: [], group: null, contextWindow: null, free: false }
const decisionModel = { ...textModel, name: 'GPT-6 Luna (decisão)', modality: 'decision' as const, decision: { maxInputTokens: 1050000, maxQuestions: 1000, questionTypes: ['noul', 'score', 'choice'], confidence: true, inputPricePerMillionUsd: 0.1, requestPriceUsd: null } }
const hooks = vi.hoisted(() => ({ byModality: vi.fn() }))

vi.mock('framer-motion', () => framerMotionMock())
vi.mock('@nandobfer/integracoes/modules/integrations/ia/features/ai/hooks/useAiModelFavorites', () => ({ useAiModelFavorites: () => ({ favorites: [], setFavorite: vi.fn(), isFavorite: () => false }) }))
vi.mock('@nandobfer/integracoes/modules/integrations/ia/features/ai/hooks/useAi', () => ({
  useAiModelsByModality: (...args: unknown[]) => hooks.byModality(...args),
  useAiAgents: () => ({ data: [], isError: false, error: null }),
  useRefreshAiModels: () => vi.fn(),
}))
// Busca simplificada: um botão por opção (com a chave única de cada uma).
vi.mock('@nandobfer/integracoes/modules/react/ui/search-picker', () => ({
  SearchPicker: ({ trigger, items, onPick, getKey, renderItem }: { trigger: React.ReactElement; items: { id: string }[]; onPick: (item: unknown) => void; getKey: (item: unknown) => string; renderItem: (item: unknown) => React.ReactNode }) => (
    <div>
      {trigger}
      {items.map((item) => (
        <button key={getKey(item)} type="button" data-key={getKey(item)} onClick={() => onPick(item)}>
          {renderItem(item)}
        </button>
      ))}
    </div>
  ),
}))

import { AiModelsCard } from '@nandobfer/integracoes/modules/integrations/ia/features/ai/components/AiModelsCard'
import { ProviderModelCard } from '@nandobfer/integracoes/modules/integrations/ia/features/ai/components/shared/ProviderModelCard'

afterEach(() => cleanup())

const query = (data: unknown[]) => ({ data, isLoading: false, isFetching: false, isError: false, error: null, refetch: vi.fn() })

type Values = { provider: 'openai'; model: string | null; agent: null; variant: string | null; modality: 'text' | 'decision' }

function Harness({ modalities, onValues, initial }: { modalities?: ('text' | 'decision')[]; onValues: (values: Values) => void; initial?: Partial<Values> }) {
  const form = useForm<Values>({ defaultValues: { provider: 'openai', model: null, agent: null, variant: null, modality: 'text', ...initial } })
  return (
    <>
      <ProviderModelCard form={form} providers={[]} fixedProvider="openai" hideAgent modalities={modalities} names={{ provider: 'provider', model: 'model', agent: 'agent', variant: 'variant', modality: 'modality' }} />
      <button type="button" onClick={() => onValues(form.getValues())}>
        ler valores
      </button>
    </>
  )
}

describe('modelos de decisão na interface', () => {
  it('a página do provedor junta texto e decisão, com o selo e os limites nos de decisão', () => {
    hooks.byModality.mockReturnValue(query([textModel, decisionModel]))
    render(<AiModelsCard provider="openai" dirty={false} />)
    expect(hooks.byModality).toHaveBeenCalledWith('openai', ['text', 'decision'], true)
    const rows = screen.getAllByRole('listitem')
    expect(rows).toHaveLength(2)
    expect(rows[0]!.textContent).not.toContain('Decisão')
    expect(rows[1]!.textContent).toContain('Decisão')
    expect(rows[1]!.textContent).toContain('1.000 perguntas')
  })

  it('com `modalities`, a escolha de um modelo de decisão grava a modalidade; o de mesmo id em texto também', () => {
    hooks.byModality.mockReturnValue(query([textModel, decisionModel]))
    const onValues = vi.fn()
    render(<Harness modalities={['text', 'decision']} onValues={onValues} />)
    expect(hooks.byModality).toHaveBeenCalledWith('openai', ['text', 'decision'])
    const options = screen.getAllByRole('button').filter((button) => button.dataset.key)
    expect(options.map((button) => button.dataset.key)).toEqual(['text:gpt-6-luna', 'decision:gpt-6-luna'])
    expect(options[1]!.textContent).toContain('Decisão')
    fireEvent.click(options[1]!)
    fireEvent.click(screen.getByText('ler valores'))
    expect(onValues).toHaveBeenLastCalledWith(expect.objectContaining({ model: 'gpt-6-luna', modality: 'decision' }))
    fireEvent.click(options[0]!)
    fireEvent.click(screen.getByText('ler valores'))
    expect(onValues).toHaveBeenLastCalledWith(expect.objectContaining({ model: 'gpt-6-luna', modality: 'text' }))
  })

  it('falha parcial: a página do provedor mostra os de texto e o aviso com "Tentar de novo" para a decisão (F6)', () => {
    const retryFailed = vi.fn()
    hooks.byModality.mockReturnValue({ ...query([textModel]), partialError: { modality: 'decision', error: new Error('falhou') }, retryFailed })
    render(<AiModelsCard provider="openai" dirty={false} />)
    expect(screen.getAllByRole('listitem')).toHaveLength(1)
    expect(screen.getByRole('alert').textContent).toContain('Não foi possível listar os modelos de decisão')
    fireEvent.click(screen.getByText('Tentar de novo'))
    expect(retryFailed).toHaveBeenCalledOnce()
  })

  it('falha parcial no seletor: as opções da modalidade que respondeu continuam e o aviso aparece (F6)', () => {
    hooks.byModality.mockReturnValue({ ...query([decisionModel]), partialError: { modality: 'text', error: new Error('falhou') }, retryFailed: vi.fn() })
    render(<Harness modalities={['text', 'decision']} onValues={vi.fn()} />)
    expect(screen.getAllByRole('button').filter((button) => button.dataset.key).map((button) => button.dataset.key)).toEqual(['decision:gpt-6-luna'])
    expect(screen.getByRole('alert').textContent).toContain('Não foi possível listar os modelos de texto')
  })

  it('decisão salva com o catálogo de decisão em falha: não empresta as variantes do mesmo id em texto (F9)', () => {
    const textWithVariants = { ...textModel, variants: ['low', 'high'] }
    hooks.byModality.mockReturnValue({ ...query([textWithVariants]), partialError: { modality: 'decision', error: new Error('falhou') }, retryFailed: vi.fn() })
    render(<Harness modalities={['text', 'decision']} onValues={vi.fn()} initial={{ model: 'gpt-6-luna', modality: 'decision' }} />)
    expect(document.getElementById('ai-variant')).toBeNull()
    expect(document.getElementById('ai-model')?.textContent).toContain('gpt-6-luna')
    expect(document.getElementById('ai-model')?.textContent).not.toContain('GPT-6 Luna')
    expect(screen.getByRole('alert').textContent).toContain('Não foi possível listar os modelos de decisão')
  })

  it('texto salvo com o mesmo id nos dois catálogos: usa as variantes da entrada de texto (F9)', () => {
    const textWithVariants = { ...textModel, variants: ['low', 'high'] }
    hooks.byModality.mockReturnValue(query([textWithVariants, decisionModel]))
    render(<Harness modalities={['text', 'decision']} onValues={vi.fn()} initial={{ model: 'gpt-6-luna', modality: 'text' }} />)
    expect(document.getElementById('ai-variant')).not.toBeNull()
  })

  it('sem `modalities`, o card pede só a lista de sempre e não grava modalidade', () => {
    hooks.byModality.mockReturnValue(query([textModel]))
    const onValues = vi.fn()
    render(<Harness onValues={onValues} />)
    expect(hooks.byModality).toHaveBeenCalledWith('openai', undefined)
    fireEvent.click(screen.getAllByRole('button').find((button) => button.dataset.key)!)
    fireEvent.click(screen.getByText('ler valores'))
    expect(onValues).toHaveBeenLastCalledWith(expect.objectContaining({ model: 'gpt-6-luna', modality: 'text' }))
  })
})
