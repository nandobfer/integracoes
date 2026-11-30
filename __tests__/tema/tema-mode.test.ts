/**
 * @vitest-environment happy-dom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isThemeModePreference, readStoredThemeMode, resolveInitialThemeMode, themeModeScript, THEME_MODE_STORAGE_KEY } from '@nandobfer/integracoes/modules/integrations/tema'

/** Modo padrão do app (`/tema`): resolução do modo inicial e o script do `<head>`. */

describe('resolveInitialThemeMode', () => {
  it('o modo guardado neste navegador vence o padrão', () => {
    expect(resolveInitialThemeMode('dark', 'light')).toBe('dark')
    expect(resolveInitialThemeMode('light', 'system', true)).toBe('light')
  })

  it('sem escolha: o padrão; "system" segue o sistema e, desconhecido (servidor), cai no Claro', () => {
    expect(resolveInitialThemeMode(null, 'dark')).toBe('dark')
    expect(resolveInitialThemeMode(undefined, 'light', true)).toBe('light')
    expect(resolveInitialThemeMode(null, 'system', true)).toBe('dark')
    expect(resolveInitialThemeMode(null, 'system', false)).toBe('light')
    expect(resolveInitialThemeMode(null, 'system')).toBe('light')
    expect(resolveInitialThemeMode('sepia', 'system', true)).toBe('dark')
  })

  it('preferências válidas', () => {
    expect(['light', 'dark', 'system'].every(isThemeModePreference)).toBe(true)
    expect(isThemeModePreference('sepia')).toBe(false)
  })
})

describe('themeModeScript', () => {
  const root = document.documentElement
  const run = (script: string) => new Function(script)()
  const mockSystem = (dark: boolean) => {
    window.matchMedia = vi.fn((query: string) => ({ matches: dark && query.includes('dark') })) as unknown as typeof window.matchMedia
  }

  beforeEach(() => {
    localStorage.clear()
    document.cookie = `${THEME_MODE_STORAGE_KEY}=; max-age=0; path=/`
    root.removeAttribute('data-theme')
    root.removeAttribute('data-theme-mode')
    root.style.colorScheme = ''
  })
  afterEach(() => vi.restoreAllMocks())

  it('sem padrão: comportamento antigo (sem escolha guardada, fica o que o servidor renderizou)', () => {
    root.dataset.theme = 'light'
    run(themeModeScript())
    expect(root.dataset.theme).toBe('light')
    localStorage.setItem(THEME_MODE_STORAGE_KEY, 'dark')
    run(themeModeScript())
    expect(root.dataset).toMatchObject({ theme: 'dark', themeMode: 'dark' })
    expect(root.style.colorScheme).toBe('dark')
  })

  it('com padrão fixo: aplica quando não há escolha guardada; a escolha guardada vence', () => {
    run(themeModeScript(THEME_MODE_STORAGE_KEY, 'dark'))
    expect(root.dataset.theme).toBe('dark')
    localStorage.setItem(THEME_MODE_STORAGE_KEY, 'light')
    run(themeModeScript(THEME_MODE_STORAGE_KEY, 'dark'))
    expect(root.dataset.theme).toBe('light')
  })

  it('escolha só no cookie (localStorage apagado ou bloqueado) vence o padrão', () => {
    mockSystem(false)
    document.cookie = `${THEME_MODE_STORAGE_KEY}=dark; path=/`
    run(themeModeScript(THEME_MODE_STORAGE_KEY, 'light'))
    expect(root.dataset.theme).toBe('dark')
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado')
    })
    root.dataset.theme = 'light'
    run(themeModeScript(THEME_MODE_STORAGE_KEY, 'system'))
    expect(root.dataset.theme).toBe('dark')
  })

  it('readStoredThemeMode: localStorage e, sem ele, o cookie', () => {
    expect(readStoredThemeMode()).toBeNull()
    document.cookie = `${THEME_MODE_STORAGE_KEY}=dark; path=/`
    expect(readStoredThemeMode()).toBe('dark')
    localStorage.setItem(THEME_MODE_STORAGE_KEY, 'light')
    expect(readStoredThemeMode()).toBe('light')
  })

  it('com "system": segue o sistema operacional', () => {
    mockSystem(true)
    run(themeModeScript(THEME_MODE_STORAGE_KEY, 'system'))
    expect(root.dataset).toMatchObject({ theme: 'dark', themeMode: 'dark' })
    mockSystem(false)
    run(themeModeScript(THEME_MODE_STORAGE_KEY, 'system'))
    expect(root.dataset.theme).toBe('light')
  })
})
