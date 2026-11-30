import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'

/** Editor por blocos da Landing Page no servidor: rascunho, operações validadas, permissões, eventos, CSS e sanitizador. */

const mocks = vi.hoisted(() => ({ audit: vi.fn(async (_entry: unknown) => undefined), trigger: vi.fn(async (_channel: string, _event: string, _payload: unknown) => undefined) }))

vi.mock('@nandobfer/integracoes/modules/server/services', async (original) => ({
  ...(await original<typeof import('@nandobfer/integracoes/modules/server/services')>()),
  recordAudit: mocks.audit,
  loggerFor: () => ({ warn: vi.fn(), info: vi.fn(), error: vi.fn(), debug: vi.fn() }),
}))
vi.mock('@nandobfer/integracoes/modules/server/runtime', async (original) => ({
  ...(await original<typeof import('@nandobfer/integracoes/modules/server/runtime')>()),
  hasRuntime: () => true,
  runtime: () => ({ realtime: { trigger: mocks.trigger } }),
}))

import { landingDocumentSchemas, type LandingAbilities, type LandingDocument } from '@nandobfer/integracoes/modules/integrations/landing'
import {
  scopeUtilities,
  createLandingCssCompiler,
  landingEditorContentOptions,
  landingServer,
  sanitizeSlotHtml,
  slotRefusalMessage,
  type LandingDraftStore,
  type LandingLockStore,
  type LandingFileStore,
  getLandingImage,
  landingFileType,
  type StoredLandingLock,
  releaseExpiredLandingEditorLocks,
  type StoredLandingDraft,
  type StoredLandingVersion,
} from '@nandobfer/integracoes/modules/integrations/landing/server'
import { factory, testModel } from './fixtures'

let versions: StoredLandingVersion[]
let draft: StoredLandingDraft | null
let abilities: LandingAbilities
const writes: string[] = []

const drafts: LandingDraftStore = {
  get: async () => (draft ? structuredClone(draft) : null),
  create: async (record) => {
    if (draft) return false
    writes.push('create')
    draft = structuredClone(record)
    return true
  },
  replace: async (expected, record) => {
    if (!draft || draft.revisao !== expected) return false
    writes.push('replace')
    draft = structuredClone(record)
    return true
  },
}

let locks: StoredLandingLock[] = []
const expired = (lock: StoredLandingLock, before: { sinal: Date; interacao: Date }) => lock.sinalEm < before.sinal || (lock.motivo !== 'ia' && lock.interacaoEm < before.interacao)
const lockStore: LandingLockStore = {
  list: async () => locks.map((lock) => ({ ...lock })),
  acquire: async (lock, before) => {
    const current = locks.find((item) => item.blocoId === lock.blocoId)
    if (current && current.clientId !== lock.clientId && !expired(current, before)) return false
    locks = [...locks.filter((item) => item.blocoId !== lock.blocoId), lock]
    return true
  },
  heartbeatProposal: async (propostaId, now) => {
    for (const lock of locks) if (lock.propostaId === propostaId) lock.sinalEm = now
  },
  heartbeat: async (clientId, now, interacao) => {
    for (const lock of locks) if (lock.clientId === clientId) Object.assign(lock, interacao ? { sinalEm: now, interacaoEm: now } : { sinalEm: now })
  },
  release: async (blocoId, clientId) => {
    const before = locks.length
    locks = locks.filter((item) => !(item.blocoId === blocoId && item.clientId === clientId))
    return locks.length !== before
  },
  releaseExpired: async (before) => {
    const gone = locks.filter((lock) => expired(lock, before)).map((lock) => lock.blocoId)
    locks = locks.filter((lock) => !expired(lock, before))
    return gone
  },
}

const fileWrites: string[] = []
const fileRecords = new Map<string, { id: string; finalidade: string; chave: string; tipo: string }>()
const fileStore: LandingFileStore = {
  put: async (key) => void fileWrites.push(key),
  get: async () => ({ body: Buffer.from('img') }),
  save: async (record) => void fileRecords.set(record.id, record),
  find: async (id) => (fileRecords.get(id) as never) ?? null,
  convertToPdf: async () => Buffer.from('%PDF'),
}

let cssCompile = vi.fn(async (_doc: LandingDocument) => ({ hash: 'h1', css: '.pt-400{}', classesInvalidas: [] as string[] }))

const adapter = () =>
  landingServer<LandingDocument>({
    store: {
      list: async (limit) => [...versions].sort((a, b) => b.versao - a.versao).slice(0, limit),
      find: async (versao) => versions.find((item) => item.versao === versao) ?? null,
      create: async (record) => {
        versions.push(record)
        return true
      },
    },
    ...landingEditorContentOptions(testModel()),
    publisherNames: async (ids) => new Map(ids.map((id) => [id, `Pessoa ${id}`])),
    editor: { model: testModel(), drafts, abilities: async () => abilities, css: { compile: (doc) => cssCompile(doc) }, locks: lockStore, files: fileStore },
  })

const call = async (method: string, routePath: string, body?: unknown) => {
  const found = adapter().routes!.find((item) => item.method === method && item.path === routePath)
  if (!found) throw new Error(`rota ${method} ${routePath} não existe`)
  const request = new Request(`http://app/api/integrations/${routePath}`, { method, ...(body ? { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } } : {}) })
  const response = await found.handler({ request, params: {}, actor: { id: 'u1' } })
  return { status: response.status, body: await response.json() }
}

const patch = (ops: unknown[], extra: Record<string, unknown> = {}) => call('PATCH', 'landing/draft', { revisao: draft?.revisao ?? 0, clientId: 'cliente-1', ops, confirmar: true, ...extra })

beforeEach(() => {
  vi.clearAllMocks()
  versions = []
  draft = null
  writes.length = 0
  locks = []
  fileWrites.length = 0
  fileRecords.clear()
  abilities = { ver: true, editar: true, ia: true, publicar: true }
  cssCompile = vi.fn(async (_doc: LandingDocument) => ({ hash: 'h1', css: '.pt-400{}', classesInvalidas: [] as string[] }))
})

describe('rascunho', () => {
  it('primeira leitura cria o rascunho a partir do conteúdo de fábrica (versão 0)', async () => {
    const { status, body } = await call('GET', 'landing/draft')
    expect(status).toBe(200)
    expect(body.data).toMatchObject({ revisao: 0, baseVersao: 0, historico: [] })
    expect(body.data.documento).toEqual(factory())
  })

  it('a partir da vigente migrada (formato antigo)', async () => {
    versions.push({ versao: 3, conteudo: { titulo: 'Antigo' }, publicadoPor: 'u2', publicadoEm: new Date() })
    const { body } = await call('GET', 'landing/draft')
    expect(body.data.baseVersao).toBe(3)
    expect(body.data.documento.secoes[1].blocos[0].conteudo.texto).toBe('Antigo')
  })

  it('edição confirmada: grava, incrementa a revisão, entra no histórico, audita o campo e avisa o editor depois de gravar', async () => {
    await call('GET', 'landing/draft')
    const result = await patch([{ op: 'set-field', bloco: 'inicio-titulo', campo: 'texto', valor: '  Novo título ' }])
    expect(result.status).toBe(200)
    expect(result.body.data.revisao).toBe(1)
    expect(result.body.data.documento.secoes[1].blocos[0].conteudo.texto).toBe('Novo título')
    expect(draft!.historico).toEqual([expect.objectContaining({ por: 'u1', acao: 'editar', descricao: 'Editou Título · Início' })])
    expect(mocks.audit).toHaveBeenCalledWith(expect.objectContaining({ entidade: 'LandingRascunho', acao: 'EDITAR', antes: expect.objectContaining({ campo: 'inicio-titulo.texto', valor: 'Olá' }), depois: expect.objectContaining({ valor: 'Novo título' }) }))
    expect(mocks.trigger).toHaveBeenCalledWith('presence-integration-landing-editor', 'landing-draft-patched', expect.objectContaining({ revisao: 1, clientId: 'cliente-1', blocos: ['inicio-titulo'], porNome: 'Pessoa u1' }))
  })

  it('salvamento parcial (digitando): grava sem histórico nem auditoria', async () => {
    await call('GET', 'landing/draft')
    await patch([{ op: 'set-field', bloco: 'inicio-titulo', campo: 'texto', valor: 'Digit' }], { confirmar: false })
    expect(draft!.revisao).toBe(1)
    expect(draft!.historico).toEqual([])
    expect(mocks.audit).not.toHaveBeenCalled()
  })

  it('conteúdo inválido: 422 com a mensagem e NADA gravado nem avisado', async () => {
    await call('GET', 'landing/draft')
    writes.length = 0
    const empty = await patch([{ op: 'set-field', bloco: 'inicio-titulo', campo: 'texto', valor: '' }])
    expect(empty).toMatchObject({ status: 422, body: { error: 'Informe o título' } })
    const rule = await patch([{ op: 'remove-section', secao: 'rodape' }])
    expect(rule).toMatchObject({ status: 422, body: { error: 'A seção "Rodapé" é obrigatória' } })
    expect(writes).toEqual([])
    expect(mocks.trigger).not.toHaveBeenCalled()
    expect(mocks.audit).not.toHaveBeenCalled()
  })

  it('elemento removido por outra pessoa: 409 com a explicação', async () => {
    await call('GET', 'landing/draft')
    expect(await patch([{ op: 'set-field', bloco: 'sumiu', campo: 'texto', valor: 'x' }])).toMatchObject({ status: 409, body: { code: 'DRAFT_CONFLICT' } })
  })

  it('slot com HTML proibido é recusado; HTML limpo é aceito', async () => {
    await call('GET', 'landing/draft')
    const slot = { id: 'slot-1', tipo: 'slot', origem: 'pessoa', conteudo: { nome: 'Faixa', html: '<p onclick="x()">oi</p><script>alert(1)</script>' }, estilo: factory().secoes[1].blocos[0].estilo, espacamento: { antes: { base: null, lg: null }, depois: { base: null, lg: null } }, colunas: { base: null, lg: null } }
    const refused = await patch([{ op: 'insert-block', secao: 'inicio', indice: 0, bloco: slot }])
    expect(refused.status).toBe(422)
    expect(refused.body.error).toContain('script')
    const ok = await patch([{ op: 'insert-block', secao: 'inicio', indice: 0, bloco: { ...slot, conteudo: { nome: 'Faixa', html: '<p class="text-primary">oi</p>' } } }])
    expect(ok.status).toBe(200)
  })

  it('compare-and-set: outra gravação no meio é reaplicada sobre a revisão nova', async () => {
    await call('GET', 'landing/draft')
    const replace = drafts.replace
    let raced = false
    drafts.replace = async (expected, record) => {
      if (!raced) {
        raced = true
        draft = { ...draft!, revisao: draft!.revisao + 1 }
        return false
      }
      return replace(expected, record)
    }
    const result = await patch([{ op: 'set-field', bloco: 'inicio-texto', campo: 'texto', valor: 'Depois da corrida' }])
    drafts.replace = replace
    expect(result.body.data.revisao).toBe(2)
  })
})

describe('permissões', () => {
  it('sem editar: 403 no rascunho; quem só vê recebe o estado sem rascunho', async () => {
    abilities = { ver: true, editar: false, ia: false, publicar: false }
    expect((await call('GET', 'landing/draft')).status).toBe(403)
    expect((await patch([{ op: 'set-seo', campo: 'titulo', valor: 'x' }])).status).toBe(403)
    const state = await call('GET', 'landing/editor')
    expect(state.body.data).toMatchObject({ capacidades: abilities, rascunho: null, vigente: null })
    expect(state.body.data.documentoVigente).toEqual(factory())
  })

  it('sem ver: 403 até no estado', async () => {
    abilities = { ver: false, editar: false, ia: false, publicar: false }
    expect((await call('GET', 'landing/editor')).status).toBe(403)
  })

  it('descartar exige publicar; restaurar exige editar', async () => {
    versions.push({ versao: 1, conteudo: factory(), publicadoPor: 'u2', publicadoEm: new Date() })
    abilities = { ver: true, editar: true, ia: false, publicar: false }
    expect((await call('POST', 'landing/draft/discard')).status).toBe(403)
    const restored = await call('POST', 'landing/draft/restore', { versao: 1 })
    expect(restored.status).toBe(200)
    expect(mocks.audit).toHaveBeenCalledWith(expect.objectContaining({ acao: 'RESTAURAR' }))
    expect(mocks.trigger).toHaveBeenCalledWith('presence-integration-landing-editor', 'landing-draft-reset', expect.objectContaining({ motivo: 'restaurar' }))
  })

  it('modo editor não expõe a publicação antiga por conteúdo do cliente', () => {
    expect(adapter().routes!.some((item) => item.method === 'POST' && item.path === 'landing/versions')).toBe(false)
  })
})

describe('resumo do rascunho', () => {
  it('resume o que muda em relação à vigente e avisa a falta de botão de sessão', async () => {
    await call('GET', 'landing/draft')
    await patch([{ op: 'remove-block', bloco: 'topo-botoes' }])
    const { body } = await call('GET', 'landing/draft/summary')
    expect(body.data).toMatchObject({ texto: '1 seção alterada, 1 elemento removido', proximaVersao: 1 })
    expect(body.data.avisos[0]).toContain('sem nenhum botão de sessão')
  })
})

describe('sanitizador', () => {
  it.each([
    ['<script>alert(1)</script><p>x</p>', 'script'],
    ['<p onmouseover="x()">x</p>', 'atributos on…'],
    ['<iframe src="https://x"></iframe>', 'iframe'],
    ['<object data="x"></object>', 'object'],
    ['<embed src="x">', 'embed'],
    ['<a href="javascript:alert(1)">x</a>', 'links javascript:'],
    ['<p style="background:url(https://x)">x</p>', 'style com url(), expression ou @import'],
    ['<p style="width:expression(alert(1))">x</p>', 'style com url(), expression ou @import'],
  ])('recusa %s', (html, item) => {
    const result = sanitizeSlotHtml(html)
    expect(result.proibidos).toContain(item)
    expect(result.html).not.toMatch(/script|onmouseover|iframe|object|embed|javascript:|url\(|expression/)
    expect(slotRefusalMessage(result)).toContain(item)
  })

  it('classe que tenta escapar do CSS é recusada; classes do Tailwind passam', () => {
    const result = sanitizeSlotHtml('<div class="grid md:grid-cols-2 bg-[url(https://x)] text-primary">x</div>')
    expect(result.classesRecusadas).toEqual(['bg-[url(https://x)]'])
    expect(result.html).toBe('<div class="grid md:grid-cols-2 text-primary">x</div>')
    expect(sanitizeSlotHtml('<section class="py-800"><h2 class="font-display">Oi</h2><a href="/termos">Termos</a><img src="https://x/y.png" alt="y"></section>')).toMatchObject({ proibidos: [], classesRecusadas: [], alterado: false })
  })
})

describe('CSS compilado', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'landing-css-'))
  const entry = path.join(dir, 'entry.css')
  writeFileSync(entry, '@import "tailwindcss/theme.css" layer(theme);\n@import "tailwindcss/utilities.css" layer(utilities);\n@theme { --spacing-800: 4rem; --color-primary: #123456; }\n')
  const compiler = () => createLandingCssCompiler({ entry, root: process.cwd() })

  it('gera só as classes do documento (tokens e slots) e aponta as inválidas', async () => {
    const doc = factory()
    doc.secoes[1].espacamento.topo = { base: '800', lg: null }
    doc.secoes[1].blocos[0].estilo.cor = 'primary'
    doc.secoes[1].blocos.push({ ...structuredClone(doc.secoes[1].blocos[1]), id: 'slot', tipo: 'slot', conteudo: { nome: 's', html: '<p class="italic classe-que-nao-existe">x</p>' } })
    expect(landingDocumentSchemas(testModel()).document.safeParse(doc).success).toBe(true)
    const result = await compiler().compile(doc)
    expect(result.css).toContain('.pt-800')
    expect(result.css).toContain('.text-primary')
    expect(result.css).toContain('.italic')
    expect(result.css).not.toContain('.underline')
    expect(result.classesInvalidas).toEqual(['classe-que-nao-existe'])
    // Escopos: tokens só dentro da página; classes de slot só dentro dos slots (não vencem `md:hidden` do app).
    expect(result.css).toMatch(/:where\(\[data-landing-doc\]\) \{[^]*\.pt-800/)
    expect(result.css).toMatch(/:where\(\[data-landing-slot\]\) \{[^]*\.italic/)
    expect(result.css).not.toMatch(/\.w-full\s*\{/)
    expect(result.hash).toMatch(/^[a-f0-9]{32}$/)
  })

  it('cache por hash: o mesmo documento não recompila (usa o armazenamento)', async () => {
    const stored = new Map<string, string>()
    const store = { get: vi.fn(async (hash: string) => stored.get(hash) ?? null), put: vi.fn(async (hash: string, css: string) => void stored.set(hash, css)) }
    const first = await createLandingCssCompiler({ entry, root: process.cwd(), store }).compile(factory())
    const second = await createLandingCssCompiler({ entry, root: process.cwd(), store }).compile(factory())
    expect(second.css).toBe(first.css)
    expect(store.put).toHaveBeenCalledTimes(1)
  })
})

describe('escopo do CSS', () => {
  it('envolve só a camada de utilidades, mantendo media queries dentro', () => {
    const css = '@layer theme {\n  :root { --x: 1; }\n}\n@layer utilities {\n  .flex { display: flex; }\n  @media (width >= 64rem) {\n    .lg\\:pt-8 { padding-top: 2rem; }\n  }\n}\n'
    const scoped = scopeUtilities(css, ':where([data-landing-slot])')
    expect(scoped).toContain('@layer theme {\n  :root { --x: 1; }\n}')
    expect(scoped).toContain('@layer utilities {\n:where([data-landing-slot]) {\n  .flex { display: flex; }')
    expect(scoped.trim().endsWith('}\n}')).toBe(true)
    expect(scopeUtilities('.a{}', 'x')).toBe('.a{}')
  })
})

describe('publicação do rascunho', () => {
  const ready = async () => {
    await call('GET', 'landing/draft')
    await patch([{ op: 'set-field', bloco: 'inicio-titulo', campo: 'texto', valor: 'Publicável' }])
  }

  it('publica o rascunho GRAVADO (com o CSS), registra no histórico e avisa o editor', async () => {
    await ready()
    const result = await call('POST', 'landing/publish', { revisao: draft!.revisao, notas: 'Primeira' })
    expect(result).toMatchObject({ status: 201, body: { data: { versao: 1 } } })
    expect(versions[0]).toMatchObject({ versao: 1, notas: 'Primeira', css: '.pt-400{}', cssHash: 'h1' })
    expect((versions[0].conteudo as LandingDocument).secoes[1].blocos[0].conteudo.texto).toBe('Publicável')
    expect(draft!.baseVersao).toBe(1)
    expect(draft!.historico.at(-1)).toMatchObject({ acao: 'publicar' })
    expect(mocks.audit).toHaveBeenCalledWith(expect.objectContaining({ entidade: 'LandingPage', acao: 'PUBLICAR', depois: expect.objectContaining({ resumo: '1 seção alterada' }) }))
    expect(mocks.trigger).toHaveBeenCalledWith('presence-integration-landing-editor', 'landing-draft-published', expect.objectContaining({ versao: 1 }))
  })

  it('revisão revisada diferente da gravada: 409 e nada publicado', async () => {
    await ready()
    const result = await call('POST', 'landing/publish', { revisao: draft!.revisao - 1, notas: '' })
    expect(result).toMatchObject({ status: 409, body: { code: 'DRAFT_CHANGED' } })
    expect(versions).toEqual([])
  })

  it('igual à vigente: 400; falha no CSS: 422 — nos dois, nada publicado nem auditado', async () => {
    await call('GET', 'landing/draft')
    expect((await call('POST', 'landing/publish', { revisao: draft!.revisao, notas: '' })).status).toBe(400)
    await patch([{ op: 'set-field', bloco: 'inicio-titulo', campo: 'texto', valor: 'Outro' }])
    mocks.audit.mockClear()
    mocks.trigger.mockClear()
    cssCompile.mockRejectedValueOnce(new Error('tailwind'))
    expect(await call('POST', 'landing/publish', { revisao: draft!.revisao, notas: '' })).toMatchObject({ status: 422, body: { code: 'CSS_FAILED' } })
    expect(versions).toEqual([])
    expect(mocks.audit).not.toHaveBeenCalled()
    expect(mocks.trigger).not.toHaveBeenCalled()
  })

  it('slot gravado com HTML proibido não chega ao ar', async () => {
    await call('GET', 'landing/draft')
    const doc = structuredClone(factory())
    doc.secoes[1].blocos.push({ ...structuredClone(doc.secoes[1].blocos[1]), id: 'slot-x', tipo: 'slot', conteudo: { nome: 's', html: '<p onclick="x()">oi</p>' } })
    draft = { ...draft!, documento: doc }
    expect((await call('POST', 'landing/publish', { revisao: draft.revisao, notas: '' })).status).toBe(422)
    expect(versions).toEqual([])
  })

  it('sem publicar: 403', async () => {
    await ready()
    abilities = { ver: true, editar: true, ia: true, publicar: false }
    expect((await call('POST', 'landing/publish', { revisao: draft!.revisao, notas: '' })).status).toBe(403)
  })
})

describe('travas', () => {
  const asOther = async (fn: () => Promise<unknown>) => fn()

  it('elemento travado por outra sessão: a gravação recusa com o nome (409) e nada muda', async () => {
    await call('GET', 'landing/draft')
    expect((await call('POST', 'landing/locks', { blocoId: 'inicio-titulo', clientId: 'outra-sessao' })).status).toBe(200)
    const before = draft!.revisao
    const refused = await patch([{ op: 'set-field', bloco: 'inicio-titulo', campo: 'texto', valor: 'x' }])
    expect(refused).toMatchObject({ status: 409, body: { code: 'LOCKED', error: 'Pessoa u1 está editando este elemento. Aguarde a liberação.' } })
    expect(draft!.revisao).toBe(before)
    // A própria sessão dona da trava grava normalmente.
    expect((await patch([{ op: 'set-field', bloco: 'inicio-titulo', campo: 'texto', valor: 'x' }], { clientId: 'outra-sessao' })).status).toBe(200)
  })

  it('mover ou remover a seção confere as travas de todos os blocos dela', async () => {
    await call('GET', 'landing/draft')
    await call('POST', 'landing/locks', { blocoId: 'recursos-cartoes', clientId: 'outra-sessao' })
    expect((await patch([{ op: 'remove-section', secao: 'recursos' }])).status).toBe(409)
    expect((await patch([{ op: 'move-section', secao: 'recursos', indice: 1 }])).status).toBe(409)
  })

  it('segunda sessão não pega a trava; vencida (30 s sem sinal ou 5 min sem interação) é liberada', async () => {
    await call('GET', 'landing/draft')
    await call('POST', 'landing/locks', { blocoId: 'inicio-texto', clientId: 'sessao-a1' })
    expect((await call('POST', 'landing/locks', { blocoId: 'inicio-texto', clientId: 'sessao-b1' })).status).toBe(409)
    locks[0].sinalEm = new Date(Date.now() - 31_000)
    expect((await call('GET', 'landing/locks')).body.data).toEqual([])
    expect((await call('POST', 'landing/locks', { blocoId: 'inicio-texto', clientId: 'sessao-b1' })).status).toBe(200)
    locks[0].interacaoEm = new Date(Date.now() - 5 * 60_000 - 1000)
    mocks.trigger.mockClear()
    expect(await releaseExpiredLandingEditorLocks()).toEqual(['inicio-texto'])
    expect(mocks.trigger).toHaveBeenCalledWith('presence-integration-landing-editor', 'landing-locks-changed', { blocos: ['inicio-texto'] })
    expect(await releaseExpiredLandingEditorLocks()).toEqual([])
  })

  it('sinal renova; trava de IA não vence por falta de interação', async () => {
    await call('GET', 'landing/draft')
    await call('POST', 'landing/locks', { blocoId: 'inicio-texto', clientId: 'sessao-a1' })
    locks[0].sinalEm = new Date(Date.now() - 25_000)
    await call('POST', 'landing/locks/heartbeat', { clientId: 'sessao-a1', interacao: false })
    expect(Date.now() - locks[0].sinalEm.getTime()).toBeLessThan(1000)
    locks[0] = { ...locks[0], motivo: 'ia', interacaoEm: new Date(Date.now() - 60 * 60_000) }
    expect(await releaseExpiredLandingEditorLocks()).toEqual([])
    await asOther(async () => expect((await call('POST', 'landing/locks/release', { blocoId: 'inicio-texto', clientId: 'sessao-a1' })).status).toBe(200))
    expect(locks).toEqual([])
  })
})

describe('arquivos do editor', () => {
  const upload = async (name: string, type: string, size: number, finalidade = 'imagem') => {
    const form = new FormData()
    form.append('arquivo', new File([new Uint8Array(size)], name, { type }))
    form.append('finalidade', finalidade)
    const found = adapter().routes!.find((item) => item.method === 'POST' && item.path === 'landing/files')!
    const response = await found.handler({ request: new Request('http://app/api/integrations/landing/files', { method: 'POST', body: form }), params: {}, actor: { id: 'u1' } })
    return { status: response.status, body: await response.json() }
  }

  it('imagem válida: grava no armazenamento e devolve o endereço público; a rota pública só serve imagens', async () => {
    const result = await upload('foto.png', 'image/png', 100)
    expect(result.status).toBe(201)
    expect(result.body.data.url).toBe(`/api/landing/imagens/${result.body.data.id}`)
    expect(fileWrites).toEqual([`landing/imagens/${result.body.data.id}`])
    expect(await getLandingImage(result.body.data.id)).toMatchObject({ contentType: 'image/png' })
    const anexo = await upload('notas.txt', 'text/plain', 10, 'anexo')
    expect(await getLandingImage(anexo.body.data.id)).toBeNull()
    expect(await getLandingImage('../../segredo')).toBeNull()
  })

  it('tipo ou tamanho fora do permitido: recusado ANTES de gravar', async () => {
    expect(await upload('script.svg', 'image/svg+xml', 100)).toMatchObject({ status: 400, body: { error: 'Envie uma imagem PNG, JPEG, WebP ou GIF.' } })
    expect(await upload('grande.png', 'image/png', 10 * 1024 * 1024 + 1)).toMatchObject({ status: 400, body: { error: 'PNG pode ter no máximo 10 MB.' } })
    expect(await upload('planilha.xlsx', 'application/vnd.ms-excel', 10, 'anexo')).toMatchObject({ status: 400 })
    expect(await upload('texto.txt', 'text/plain', 1024 * 1024 + 1, 'anexo')).toMatchObject({ status: 400, body: { error: 'TXT pode ter no máximo 1 MB.' } })
    expect(fileWrites).toEqual([])
  })

  it('DOCX vira PDF para o modelo ler; tipo deduzido pela extensão quando o navegador não informa', async () => {
    expect(landingFileType('nota.md', '')).toBe('text/markdown')
    expect(landingFileType('doc.docx', 'application/octet-stream')).toBe('application/vnd.openxmlformats-officedocument.wordprocessingml.document')
    const result = await upload('briefing.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 100, 'anexo')
    expect(result.status).toBe(201)
    expect(fileWrites).toEqual([`landing/anexos/${result.body.data.id}`, `landing/anexos/${result.body.data.id}.pdf`])
  })

  it('anexo exige permissão de IA', async () => {
    abilities = { ver: true, editar: true, ia: false, publicar: false }
    expect((await upload('notas.txt', 'text/plain', 10, 'anexo')).status).toBe(403)
  })
})
