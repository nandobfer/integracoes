import { describe, expect, it } from 'vitest'
import { cachedInstructions, markLastMessageForCache } from '@nandobfer/integracoes/modules/integrations/ia/ai/prompt-cache'

/** Cache de prompt explícito da Anthropic (OPE-267): marcação só na Anthropic, só na última mensagem, sem alterar a entrada. */

const EPHEMERAL = { anthropic: { cacheControl: { type: 'ephemeral' } } }

describe('cache de prompt da Anthropic', () => {
  it('instruções: mensagem de sistema marcada na Anthropic; texto puro nos outros provedores', () => {
    expect(cachedInstructions('anthropic', 'sistema')).toEqual({ role: 'system', content: 'sistema', providerOptions: EPHEMERAL })
    expect(cachedInstructions('gemini', 'sistema')).toBe('sistema')
    expect(cachedInstructions('opencode-go', 'sistema')).toBe('sistema')
  })

  it('marca só a última mensagem e preserva outras opções dela', () => {
    const messages = [
      { role: 'user', content: 'a' },
      { role: 'assistant', content: 'b', providerOptions: { anthropic: { outra: 1 }, openai: { x: 1 } } },
    ]
    const marked = markLastMessageForCache('anthropic', messages)
    expect(marked[0]).toBe(messages[0])
    expect(marked[1]).toEqual({ role: 'assistant', content: 'b', providerOptions: { anthropic: { outra: 1, cacheControl: { type: 'ephemeral' } }, openai: { x: 1 } } })
  })

  it('não altera a entrada e não marca nos outros provedores', () => {
    const messages = [{ role: 'user', content: 'a' }]
    const snapshot = JSON.stringify(messages)
    markLastMessageForCache('anthropic', messages)
    expect(JSON.stringify(messages)).toBe(snapshot)
    expect(markLastMessageForCache('deepseek', messages)).toEqual(messages)
    expect(markLastMessageForCache('anthropic', [])).toEqual([])
  })
})
