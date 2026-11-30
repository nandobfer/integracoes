import { describe, expect, it } from 'vitest'

/** Tema derivado (`/tema`): a paleta inteira sai da primária, nos dois modos; CSS seguro; modo Claro/Escuro. */

import {
  contrastRatio,
  deriveTheme,
  isThemeMode,
  resolveThemeMode,
  THEME_BRIDGE_CSS,
  themeContrast,
  themeCss,
  themeModeAttributes,
  themeModeScript,
  themeVars,
} from '@nandobfer/integracoes/modules/integrations/tema'

const ZATURNO = { defaultPrimary: '#29FA94', hueShift: { reference: 155, neutral: 80, panel: 38 } }

describe('deriveTheme', () => {
  it('reproduz o tema de fábrica do Zaturno (os valores de crm.css)', () => {
    const vars = themeVars(deriveTheme(null, ZATURNO))
    expect(vars['--tema-text-light']).toBe('#13191D')
    expect(vars['--tema-text-dark']).toBe('#F3F6F7')
    expect(vars['--tema-elevation-surface-dark']).toBe('#040E15')
    expect(vars['--tema-elevation-surface-raised-dark']).toBe('#0C161B')
    expect(vars['--tema-border-dark']).toBe('#1E282E')
    expect(vars['--tema-brand-bold-light']).toBe('#00844A')
    expect(vars['--tema-brand-bold-dark']).toBe('#29FA94')
    expect(vars['--tema-brand-bold-hovered-dark']).toBe('#00E886')
    expect(vars['--tema-brand-subtlest-light']).toBe('#E7F4EB')
    expect(vars['--tema-panel']).toBe('#041E1D')
    expect(vars['--tema-panel-glow']).toBe('#002B2A')
  })

  it('cor inválida ou nula vale a de fábrica', () => {
    expect(deriveTheme('roxo', { defaultPrimary: '#8000ff' }).primary).toBe('#8000FF')
    expect(deriveTheme(null, { defaultPrimary: '#8000FF' }).primary).toBe('#8000FF')
    expect(() => deriveTheme(null, { defaultPrimary: 'x' })).toThrow()
  })

  it('garante 4,5:1 do texto sobre a marca nos dois modos e marca o ajuste do Escuro', () => {
    for (const color of ['#8000FF', '#29FA94', '#FFEE00', '#0A0A0A', '#1C5D7A']) {
      const theme = deriveTheme(color, { defaultPrimary: '#8000FF' })
      const contrast = themeContrast(theme)
      expect(contrast.light).toBeGreaterThanOrEqual(4.5)
      expect(contrast.dark).toBeGreaterThanOrEqual(4.5)
    }
    expect(deriveTheme('#8000FF', { defaultPrimary: '#8000FF' }).adjusted).toBe(true)
    expect(deriveTheme('#29FA94', ZATURNO).adjusted).toBe(false)
  })

  it('neutros acompanham a primária e o texto é legível sobre a superfície', () => {
    const purple = deriveTheme('#8000FF', { defaultPrimary: '#8000FF' })
    const blue = deriveTheme('#0057FF', { defaultPrimary: '#8000FF' })
    expect(purple.neutrals['elevation-surface'].dark).not.toBe(blue.neutrals['elevation-surface'].dark)
    for (const mode of ['light', 'dark'] as const) {
      expect(contrastRatio(purple.neutrals.text[mode], purple.neutrals['elevation-surface'][mode])).toBeGreaterThan(12)
    }
  })

  it('primária cinza gera neutros cinza (sem matiz)', () => {
    const gray = deriveTheme('#808080', { defaultPrimary: '#8000FF' })
    const hex = gray.neutrals['elevation-surface'].dark
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
    expect(Math.max(r!, g!, b!) - Math.min(r!, g!, b!)).toBeLessThanOrEqual(1)
  })
})

describe('themeCss e a ponte', () => {
  it('só emite variáveis --tema-* e --chart-* com hex', () => {
    const css = themeCss(deriveTheme('#8000FF', { defaultPrimary: '#8000FF' }))
    expect(css.startsWith(':root:root {')).toBe(true)
    expect(css).toContain('--tema-brand-bold-light: #')
    expect(css).toContain('--chart-6: #')
    expect(css).not.toMatch(/[<>]/)
  })

  it('liga os tokens do shadcn aos dois modos', () => {
    expect(THEME_BRIDGE_CSS).toContain('--primary: light-dark(var(--tema-brand-bold-light), var(--tema-brand-bold-dark));')
    expect(THEME_BRIDGE_CSS).toContain('[data-theme="light"] { color-scheme: light; }')
    for (const token of ['--background', '--foreground', '--card', '--muted-foreground', '--border', '--input', '--ring', '--sidebar']) {
      expect(THEME_BRIDGE_CSS).toContain(`${token}:`)
    }
  })
})

describe('modo Claro/Escuro', () => {
  it('cookie inválido ou ausente vira o Escuro', () => {
    expect(resolveThemeMode('light')).toBe('light')
    expect(resolveThemeMode('default')).toBe('dark')
    expect(resolveThemeMode(undefined)).toBe('dark')
    expect(resolveThemeMode(null, 'light')).toBe('light')
    expect(isThemeMode('dark')).toBe(true)
  })

  it('atributos do <html> e o script do <head>', () => {
    expect(themeModeAttributes('light')).toEqual({ 'data-theme-mode': 'light', 'data-theme': 'light', style: { colorScheme: 'light' } })
    const script = themeModeScript('meu-modo')
    expect(script).toContain('"meu-modo"')
    expect(script).toContain('return')
  })
})
