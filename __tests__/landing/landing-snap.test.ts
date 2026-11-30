import { describe, expect, it } from 'vitest'
import { columnsForWidth, dragSpacing, horizontalGuides, nearestStep, snapThreshold, snapToGuides } from '../../src/integrations/landing/react/editor/snap'

/** Arraste de espaçamento e de largura no editor: passos da escala, guias e atração corrigida pelo zoom. */

const steps = [
  { token: '0', px: 0 },
  { token: '150', px: 12 },
  { token: '300', px: 24 },
  { token: '400', px: 32 },
  { token: '800', px: 64 },
]

describe('arraste de espaçamento', () => {
  it('anda nos passos da escala (nunca um número livre nem negativo)', () => {
    expect(nearestStep(steps, 30).token).toBe('400')
    expect(nearestStep(steps, -40).token).toBe('0')
    expect(dragSpacing({ startPx: 24, delta: 36, edgeStart: 100, guides: [], scale: 1, steps }).step.token).toBe('800')
  })

  it('a distância de atração das guias é em pixels da TELA: com zoom 50% vale o dobro na página', () => {
    expect(snapThreshold(1)).toBe(8)
    expect(snapThreshold(0.5)).toBe(16)
    expect(snapToGuides(110, [100], snapThreshold(1))).toEqual({ position: 110, guide: null })
    expect(snapToGuides(110, [100], snapThreshold(0.5))).toEqual({ position: 100, guide: 100 })
  })

  it('a borda gruda na guia antes de escolher o passo', () => {
    // Borda em 100 com 24 px; o ponteiro desce 30 (130), a guia em 132 atrai: 24 + 32 = 56 → passo de 64.
    const result = dragSpacing({ startPx: 24, delta: 30, edgeStart: 100, guides: [132], scale: 1, steps })
    expect(result).toEqual({ step: { token: '800', px: 64 }, guide: 132 })
  })

  it('guias: bordas e centro dos outros elementos (menos o arrastado)', () => {
    const own = { top: 0, height: 10 }
    expect(horizontalGuides([own, { top: 100, height: 50 }], own)).toEqual([100, 150, 125])
  })
})

describe('largura em colunas', () => {
  it('arredonda para a coluna mais próxima, de 1 até o total', () => {
    expect(columnsForWidth(390, 1200, 3, 1)).toEqual({ colunas: 1, guide: 400 })
    expect(columnsForWidth(700, 1200, 3, 1)).toEqual({ colunas: 2, guide: 800 })
    expect(columnsForWidth(5000, 1200, 3, 1).colunas).toBe(3)
    expect(columnsForWidth(-10, 1200, 3, 1).colunas).toBe(1)
  })
})
