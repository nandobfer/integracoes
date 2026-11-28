import "../helpers/opex-runtime"
import { describe, expect, it } from 'vitest'
import { describeSchedule, isOutsideWindow, isOutsideWindowAt, nextRunAt, scheduleSignature, validateSchedule, type Schedule } from '@nandobfer/integracoes/modules/core/schedule'

/** Brasília = UTC-3 (sem horário de verão). */
const brt = (iso: string) => new Date(`${iso}-03:00`)

describe('janela de horário (ZC-64)', () => {
  const window = { start: '08:00', end: '18:00' }
  const everyTwoHours: Schedule = { type: 'interval', minutes: 120, window }
  /** Horário de Brasília (`YYYY-MM-DDTHH:mm`) de um instante. */
  const brtLabel = (date: Date) => new Date(date.getTime() - 3 * 3_600_000).toISOString().slice(0, 16)

  it('a cada 2 horas das 08:00 às 18:00: 08, 10, 12, 14, 16 e 18, e depois 08:00 do dia seguinte', () => {
    const runs: string[] = []
    let from = brt('2026-09-22T07:00:00')
    for (let i = 0; i < 7; i++) {
      from = nextRunAt(everyTwoHours, from)
      runs.push(brtLabel(from))
    }
    expect(runs).toEqual([
      '2026-09-22T08:00',
      '2026-09-22T10:00',
      '2026-09-22T12:00',
      '2026-09-22T14:00',
      '2026-09-22T16:00',
      '2026-09-22T18:00',
      '2026-09-23T08:00',
    ])
  })

  it('fora da janela, a próxima é a abertura seguinte (madrugada, depois do fim, fim de semana)', () => {
    expect(brtLabel(nextRunAt(everyTwoHours, brt('2026-09-22T18:00:00')))).toBe('2026-09-23T08:00')
    expect(brtLabel(nextRunAt(everyTwoHours, brt('2026-09-22T03:00:00')))).toBe('2026-09-22T08:00')
    // Sábado 26/09 às 20:00 → domingo 27/09 às 08:00: a janela não olha o dia da semana.
    expect(brtLabel(nextRunAt(everyTwoHours, brt('2026-09-26T20:00:00')))).toBe('2026-09-27T08:00')
    // Dentro da janela, fora da grade: o próximo passo da grade que começa no "Das".
    expect(brtLabel(nextRunAt(everyTwoHours, brt('2026-09-22T09:59:00')))).toBe('2026-09-22T10:00')
  })

  it('a grade recomeça no "Das" todo dia, mesmo quando o intervalo não divide o dia', () => {
    const seven: Schedule = { type: 'interval', minutes: 7 * 60, window }
    expect(brtLabel(nextRunAt(seven, brt('2026-09-22T08:00:00')))).toBe('2026-09-22T15:00')
    expect(brtLabel(nextRunAt(seven, brt('2026-09-22T15:00:00')))).toBe('2026-09-23T08:00')
    const ninety: Schedule = { type: 'interval', minutes: 90, window }
    // 08:00, 09:30, …, 15:30, 17:00 — 18:30 passaria do fim da janela.
    expect(brtLabel(nextRunAt(ninety, brt('2026-09-22T15:30:00')))).toBe('2026-09-22T17:00')
    expect(brtLabel(nextRunAt(ninety, brt('2026-09-22T17:00:00')))).toBe('2026-09-23T08:00')
  })

  it('diário, semanal e mensal com horário dentro da janela calculam igual ao agendamento sem janela', () => {
    const from = brt('2026-09-25T19:00:00')
    const cases: Schedule[] = [
      { type: 'daily', time: '09:00' },
      { type: 'weekly', days: [1], time: '09:00' },
      { type: 'monthly', day: 10, time: '09:00' },
    ]
    for (const schedule of cases) {
      expect(nextRunAt({ ...schedule, window } as Schedule, from).toISOString()).toBe(nextRunAt(schedule, from).toISOString())
    }
  })

  it('validação: recusa combinações sem execução e janelas inválidas', () => {
    expect(validateSchedule({ type: 'daily', time: '07:00', window })).toBe(
      'O horário 07:00 está fora da janela (08:00 às 18:00). Ajuste o horário ou a janela.',
    )
    expect(validateSchedule({ type: 'weekly', days: [1], time: '18:01', window })).toMatch(/fora da janela/)
    expect(validateSchedule({ type: 'daily', time: '12:00', window: { start: '18:00', end: '08:00' } })).toMatch(
      /depois do início/,
    )
    expect(validateSchedule({ type: 'daily', time: '08:00', window: { start: '08:00', end: '08:00' } })).toMatch(
      /depois do início/,
    )
    expect(validateSchedule({ type: 'interval', minutes: 24 * 60, window })).toMatch(/menor que 24 horas/)
    expect(validateSchedule({ type: 'interval', minutes: 60, window: { start: '', end: '18:00' } })).toMatch(
      /início da janela/,
    )
    expect(validateSchedule({ type: 'interval', minutes: 60, window: { start: '08:00', end: '24:00' } })).toMatch(
      /fim da janela/,
    )
    expect(validateSchedule({ type: 'daily', time: '18:00', window })).toBeNull()
    expect(validateSchedule({ type: 'monthly', day: 5, time: '08:00', window })).toBeNull()
    expect(validateSchedule(everyTwoHours)).toBeNull()
    // Sem janela, intervalo de dias continua válido.
    expect(validateSchedule({ type: 'interval', minutes: 2 * 24 * 60 })).toBeNull()
  })

  it('o resumo mostra a janela; sem janela o texto não muda', () => {
    expect(describeSchedule(everyTwoHours)).toBe('A cada 2 horas, das 08:00 às 18:00')
    expect(describeSchedule({ type: 'daily', time: '09:00', window })).toBe('Todos os dias às 09:00, das 08:00 às 18:00')
    expect(describeSchedule({ type: 'interval', minutes: 120 })).toBe('A cada 2 horas')
  })

  it('a assinatura sem janela é a mesma de antes; com janela muda e distingue janelas', () => {
    expect(scheduleSignature({ type: 'interval', minutes: 120 })).toBe('interval:120')
    expect(scheduleSignature(everyTwoHours)).toBe('interval:120|08:00-18:00')
    expect(scheduleSignature(everyTwoHours)).not.toBe(
      scheduleSignature({ type: 'interval', minutes: 120, window: { start: '09:00', end: '18:00' } }),
    )
  })

  it('isOutsideWindow: extremos contam como dentro; sem janela nunca está fora', () => {
    expect(isOutsideWindow(everyTwoHours, brt('2026-09-22T08:00:00'))).toBe(false)
    expect(isOutsideWindow(everyTwoHours, brt('2026-09-22T18:00:00'))).toBe(false)
    expect(isOutsideWindow(everyTwoHours, brt('2026-09-22T18:01:00'))).toBe(true)
    expect(isOutsideWindow(everyTwoHours, brt('2026-09-22T07:59:00'))).toBe(true)
    expect(isOutsideWindowAt({ type: 'interval', minutes: 120 }, 3 * 60)).toBe(false)
  })
})


describe('janela e intervalo em segundos', () => {

  it('intervalo em segundos não aceita janela', () => {

    expect(validateSchedule({ type: 'interval', seconds: 30, window: { start: '08:00', end: '18:00' } } as unknown as Schedule)).toMatch(/segundos não aceitam janela/)

  })

})
