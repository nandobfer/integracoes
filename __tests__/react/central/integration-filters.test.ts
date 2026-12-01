import { describe, expect, it } from "vitest"
import type { IntegrationListItemDto } from "../../../src/core/dto"
import { parseUrlFilters, serializeUrlFilters } from "../../../src/react/hooks/useUrlFilters"
import {
    DEFAULT_INTEGRATION_FILTERS,
    INTEGRATION_FILTERS_SCHEMA,
    filterIntegrations,
    hasActiveIntegrationFilters,
    type IntegrationListFilterValues,
} from "../../../src/react/central/integration-filters"

const item = (id: string, name: string, extra: Partial<IntegrationListItemDto> = {}): IntegrationListItemDto =>
    ({ id, name, description: `Descrição de ${name}`, source: "library", health: { status: "ok" }, path: `/integracoes/${id}`, configured: true, ...extra }) as IntegrationListItemDto

const ITEMS = [
    item("auth", "Autenticação"),
    item("engramind", "Engramind", { health: { status: "error" }, configured: false }),
    item("meta", "Meta (WhatsApp)", { source: "app", health: { status: "warn" } }),
    item("cep", "Consulta de CEP", { source: "app", health: { status: "unknown" }, configured: false }),
]
const IN_DEV = [{ id: "drive", name: "Google Drive", description: "Arquivos" }]
const run = (filters: Partial<IntegrationListFilterValues>) => filterIntegrations(ITEMS, IN_DEV, { ...DEFAULT_INTEGRATION_FILTERS, ...filters })
const ids = (result: ReturnType<typeof run>) => [...result.items.map((entry) => entry.id), ...result.inDevelopment.map((entry) => entry.id)]

describe("filtros da lista de integrações", () => {
    it("sem filtro, tudo na ordem da API (inclusive as em desenvolvimento)", () => {
        expect(ids(run({}))).toEqual(["auth", "engramind", "meta", "cep", "drive"])
        expect(hasActiveIntegrationFilters(DEFAULT_INTEGRATION_FILTERS)).toBe(false)
    })

    it("busca tolerante a erro de digitação e sem diferenciar acentos, por nome, descrição e id", () => {
        expect(ids(run({ busca: "autenticacao" }))).toEqual(["auth"])
        expect(ids(run({ busca: "engramnd" }))).toEqual(["engramind"])
        expect(ids(run({ busca: "whatsapp" }))).toEqual(["meta"])
        expect(ids(run({ busca: "arquivos" }))).toEqual(["drive"])
        expect(ids(run({ busca: "   " }))).toEqual(["auth", "engramind", "meta", "cep", "drive"])
    })

    it("origem, situação e configuração, isolados e combinados", () => {
        expect(ids(run({ origem: "library" }))).toEqual(["auth", "engramind"])
        expect(ids(run({ origem: "app" }))).toEqual(["meta", "cep"])
        expect(ids(run({ situacao: "error" }))).toEqual(["engramind"])
        expect(ids(run({ situacao: "unknown" }))).toEqual(["cep"])
        expect(ids(run({ config: "nao-configurada" }))).toEqual(["engramind", "cep"])
        expect(ids(run({ config: "configurada" }))).toEqual(["auth", "meta"])
        expect(ids(run({ origem: "app", config: "nao-configurada" }))).toEqual(["cep"])
        expect(ids(run({ origem: "library", situacao: "warn" }))).toEqual([])
    })

    it("'Sem teste' separa as integrações sem teste de conexão das que falharam e das ainda não verificadas (MON-11)", () => {
        const list = [...ITEMS, item("agentes", "Agentes", { health: { status: "untested" }, testable: false })]
        const by = (situacao: IntegrationListFilterValues["situacao"]) => filterIntegrations(list, [], { ...DEFAULT_INTEGRATION_FILTERS, situacao }).items.map((entry) => entry.id)
        expect(by("untested")).toEqual(["agentes"])
        expect(by("error")).toEqual(["engramind"])
        expect(by("unknown")).toEqual(["cep"])
        expect(parseUrlFilters("?situacao=untested", DEFAULT_INTEGRATION_FILTERS, INTEGRATION_FILTERS_SCHEMA).situacao).toBe("untested")
    })

    it("sem status ainda, a integração conta como 'Ainda não verificado'", () => {
        const semStatus = [item("novo", "Novo", { health: undefined as never })]
        expect(filterIntegrations(semStatus, [], { ...DEFAULT_INTEGRATION_FILTERS, situacao: "unknown" }).items.map((entry) => entry.id)).toEqual(["novo"])
    })

    it("'Em desenvolvimento' só entra na busca e some com origem, situação ou configuração", () => {
        expect(run({ busca: "drive" }).inDevelopment.map((entry) => entry.id)).toEqual(["drive"])
        for (const filters of [{ origem: "library" }, { situacao: "unknown" }, { config: "nao-configurada" }] as const) {
            expect(run(filters).inDevelopment, JSON.stringify(filters)).toEqual([])
        }
    })
})

describe("filtros na URL", () => {
    it("lê da query string; valor inválido cai no padrão", () => {
        expect(parseUrlFilters("?busca=eng&origem=app&situacao=error&config=configurada", DEFAULT_INTEGRATION_FILTERS, INTEGRATION_FILTERS_SCHEMA)).toEqual({ busca: "eng", origem: "app", situacao: "error", config: "configurada" })
        expect(parseUrlFilters("?origem=outra&situacao=x&config=y", DEFAULT_INTEGRATION_FILTERS, INTEGRATION_FILTERS_SCHEMA)).toEqual(DEFAULT_INTEGRATION_FILTERS)
    })

    it("valores padrão ficam fora da URL e os outros parâmetros continuam", () => {
        expect(serializeUrlFilters("?aba=geral", DEFAULT_INTEGRATION_FILTERS, DEFAULT_INTEGRATION_FILTERS, INTEGRATION_FILTERS_SCHEMA)).toBe("aba=geral")
        expect(serializeUrlFilters("", { ...DEFAULT_INTEGRATION_FILTERS, origem: "library" } as IntegrationListFilterValues, DEFAULT_INTEGRATION_FILTERS, INTEGRATION_FILTERS_SCHEMA)).toBe("origem=library")
    })
})
