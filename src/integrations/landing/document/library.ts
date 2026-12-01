import { z } from "zod"
import { LANDING_ID_PATTERN, newLandingId } from "./ids"
import { LANDING_SLOT_TYPE, type LandingBlockTypeModel, type LandingFieldDef, type LandingSizeOption } from "./definition"
import { responsiveSchema } from "./schema"

/**
 * Blocos genéricos da biblioteca do editor (título, texto, imagem, lista, cartões, depoimento, separador, destaque,
 * botão, botão de sessão e slot de código), com schemas estritos (sem `.default()`) e os campos do painel. O app só
 * informa os ícones dos cartões e, se quiser, troca o visual de cada um no kit.
 */

export const landingText = (label: string, max: number) =>
    z
        .string({ error: `Informe ${label}` })
        .trim()
        .min(1, `Informe ${label}`)
        .max(max, `Use no máximo ${max} caracteres`)

export const landingOptionalText = (max: number) => z.string({ error: "Texto inválido" }).trim().max(max, `Use no máximo ${max} caracteres`)

export const landingItemId = z.string({ error: "Item inválido" }).regex(LANDING_ID_PATTERN, "Item inválido")

/** Link de botão: endereço `https://`/`http://`, caminho do site (`/…`), âncora (`#…`), `mailto:` ou `tel:`. */
export const landingHref = z
    .string({ error: "Informe o link" })
    .trim()
    .min(1, "Informe o link")
    .max(500, "Use no máximo 500 caracteres")
    .refine((value) => /^(https?:\/\/[^\s]+|\/[^\s]*|#[A-Za-z0-9_-]*|mailto:[^\s]+|tel:[+\d\s()-]+)$/i.test(value), "Use um endereço https://, um caminho do site (/…), uma âncora (#…), mailto: ou tel:")

/** Imagem: endereço `https://` ou arquivo enviado (`/api/landing/imagens/<id>`). */
export const landingImageSrc = z
    .string({ error: "Escolha a imagem" })
    .trim()
    .min(1, "Escolha a imagem")
    .max(500, "Endereço da imagem muito longo")
    .refine((value) => /^(https:\/\/[^\s]+|\/api\/landing\/imagens\/[A-Za-z0-9_-]+)$/.test(value), "Use uma imagem enviada ou um endereço https://")

/** Tamanho por token com valor por modo (`{ base, lg }`, `null` = padrão do componente). */
export const landingSize = (options: readonly Pick<LandingSizeOption, "token">[], label = "tamanho") => {
    const tokens = options.map((option) => option.token)
    return responsiveSchema(z.enum((tokens.length ? tokens : ["0"]) as [string, ...string[]], { error: `Escolha um ${label} da lista` }))
}

const emptySize = () => ({ base: null, lg: null })
const isObject = (value: unknown): value is Record<string, unknown> => Boolean(value && typeof value === "object" && !Array.isArray(value))

export const LANDING_BUTTON_SIZES = [
    { valor: "pequeno", label: "Pequeno" },
    { valor: "medio", label: "Médio" },
    { valor: "grande", label: "Grande" },
] as const
export const LANDING_IMAGE_ALIGNS = [
    { valor: "esquerda", label: "À esquerda" },
    { valor: "centro", label: "Ao centro" },
    { valor: "direita", label: "À direita" },
] as const

export const LANDING_SLOT_HTML_MAX = 20000
export const LANDING_LIST_MAX = 12

export interface LandingIconOption {
    valor: string
    label: string
}

const textField = (path: string, label: string, max: number, extra: Partial<{ multilinha: boolean; opcional: boolean }> = {}): LandingFieldDef => ({ kind: "texto", path, label, max, ...extra })

export interface LandingLibraryOptions {
    /** Ícones aceitos nos cartões (o app mapeia cada valor para um componente). */
    icones: readonly LandingIconOption[]
    /** Mínimo e máximo de itens das listas e dos cartões (padrão: 1 a 12). */
    limites?: { lista?: { min: number; max: number }; cartoes?: { min: number; max: number } }
    /**
     * Controles de tamanho (opcionais; sem eles os blocos ficam como antes): largura da imagem (classe `w-{token}`,
     * com alinhamento), tamanho dos botões (Pequeno/Médio/Grande) e o quadro do ícone dos cartões (`size-{token}`).
     */
    tamanhos?: { imagem?: readonly LandingSizeOption[]; botoes?: boolean; iconeCartoes?: readonly LandingSizeOption[] }
}

/** Os blocos da biblioteca, por tipo. */
export function landingLibraryBlocks({ icones, limites = {}, tamanhos = {} }: LandingLibraryOptions): Record<string, LandingBlockTypeModel> {
    const list = limites.lista ?? { min: 1, max: LANDING_LIST_MAX }
    const cards = limites.cartoes ?? { min: 1, max: LANDING_LIST_MAX }
    const atLeast = (n: number, label: string) => (n === 1 ? `Mantenha ao menos 1 ${label}` : `Mantenha ao menos ${n} ${label}s`)
    const iconValues = icones.map((icon) => icon.valor) as [string, ...string[]]
    const icon = icones.length ? z.enum(iconValues, { error: "Escolha um ícone" }).nullable() : z.null()

    const imageSizes = tamanhos.imagem?.length ? tamanhos.imagem : null
    const iconSizes = tamanhos.iconeCartoes?.length ? tamanhos.iconeCartoes : null
    const buttonSize = z.enum(LANDING_BUTTON_SIZES.map((size) => size.valor) as [string, ...string[]], { error: "Escolha o tamanho do botão" }).nullable()
    const buttonSizeField: LandingFieldDef = { kind: "selecao", path: "tamanho", label: "Tamanho do botão", opcoes: LANDING_BUTTON_SIZES, opcional: true }
    /** Completa o conteúdo gravado antes dos controles de tamanho (`null` = o padrão de antes). */
    const withDefaults = (defaults: () => Record<string, unknown>) => (conteudo: Record<string, unknown>) => (isObject(conteudo) ? { ...defaults(), ...conteudo } : conteudo)

    const listItem = z.strictObject({ id: landingItemId, titulo: landingOptionalText(120), texto: landingText("o texto do item", 400) })
    const cardItem = z.strictObject({ id: landingItemId, icone: icon, titulo: landingText("o título do cartão", 120), texto: landingText("o texto do cartão", 400) })

    const blocks: LandingBlockTypeModel[] = [
        {
            tipo: "titulo",
            label: "Título",
            descricao: "Título de uma parte da página",
            icone: "heading",
            estilo: true,
            schema: z.strictObject({ texto: landingText("o título", 160), nivel: z.enum(["h2", "h3"], { error: "Escolha o nível" }) }),
            fields: [
                textField("texto", "Título", 160),
                {
                    kind: "selecao",
                    path: "nivel",
                    label: "Nível",
                    opcoes: [
                        { valor: "h2", label: "Título de seção" },
                        { valor: "h3", label: "Subtítulo" },
                    ],
                },
            ],
            novo: () => ({ texto: "Novo título", nivel: "h2" }),
        },
        {
            tipo: "texto",
            label: "Texto",
            descricao: "Um ou mais parágrafos",
            icone: "text",
            estilo: true,
            schema: z.strictObject({ texto: landingText("o texto", 2000) }),
            fields: [textField("texto", "Texto", 2000, { multilinha: true })],
            novo: () => ({ texto: "Escreva aqui o texto." }),
        },
        {
            tipo: "imagem",
            label: "Imagem",
            descricao: "Uma imagem enviada ou de um endereço https://, com texto alternativo",
            icone: "image",
            schema: z.strictObject({
                src: landingImageSrc,
                alt: landingText("o texto alternativo", 200),
                legenda: landingOptionalText(300),
                ...(imageSizes ? { largura: landingSize(imageSizes, "largura"), alinhamento: z.enum(LANDING_IMAGE_ALIGNS.map((item) => item.valor) as [string, ...string[]], { error: "Escolha o alinhamento" }).nullable() } : {}),
            }),
            fields: [
                { kind: "imagem", path: "src", label: "Imagem" },
                textField("alt", "Texto alternativo (para leitores de tela e buscadores)", 200),
                textField("legenda", "Legenda", 300, { opcional: true }),
                ...(imageSizes
                    ? ([
                          { kind: "tamanho", path: "largura", label: "Largura da imagem", propriedade: "w", opcoes: imageSizes, arrastavel: "horizontal" },
                          { kind: "selecao", path: "alinhamento", label: "Alinhamento da imagem", opcoes: LANDING_IMAGE_ALIGNS, opcional: true },
                      ] satisfies LandingFieldDef[])
                    : []),
            ],
            novo: () => ({ src: "https://placehold.co/1200x675/png", alt: "Imagem ilustrativa", legenda: "", ...(imageSizes ? { largura: emptySize(), alinhamento: null } : {}) }),
            ...(imageSizes ? { normalizar: withDefaults(() => ({ largura: emptySize(), alinhamento: null })) } : {}),
        },
        {
            tipo: "lista",
            label: "Lista de itens",
            descricao: "Itens com marcadores, numerados ou em passos",
            icone: "list",
            estilo: true,
            schema: z.strictObject({
                estilo: z.enum(["marcadores", "numerada", "passos"], { error: "Escolha o estilo da lista" }),
                itens: z.array(listItem).min(list.min, atLeast(list.min, "item")).max(list.max, `Use no máximo ${list.max} itens`),
            }),
            fields: [
                {
                    kind: "selecao",
                    path: "estilo",
                    label: "Estilo",
                    opcoes: [
                        { valor: "marcadores", label: "Com marcadores" },
                        { valor: "numerada", label: "Numerada" },
                        { valor: "passos", label: "Passos" },
                    ],
                },
                {
                    kind: "lista",
                    path: "itens",
                    label: "Itens",
                    itemLabel: "Item",
                    min: list.min,
                    max: list.max,
                    campos: [textField("titulo", "Título", 120, { opcional: true }), textField("texto", "Texto", 400, { multilinha: true })],
                    novoItem: () => ({ id: newLandingId("i"), titulo: "", texto: "Novo item" }),
                },
            ],
            novo: () => ({ estilo: "marcadores", itens: [{ id: newLandingId("i"), titulo: "", texto: "Primeiro item" }] }),
        },
        {
            tipo: "cartoes",
            label: "Cartões",
            descricao: "Cartões lado a lado, com ícone, título e texto",
            icone: "cards",
            estilo: true,
            schema: z.strictObject({
                itens: z.array(cardItem).min(cards.min, cards.min === 1 ? "Mantenha ao menos 1 cartão" : `Mantenha ao menos ${cards.min} cartões`).max(cards.max, `Use no máximo ${cards.max} cartões`),
                ...(iconSizes ? { tamanhoIcone: landingSize(iconSizes, "tamanho de ícone") } : {}),
            }),
            ...(iconSizes ? { normalizar: withDefaults(() => ({ tamanhoIcone: emptySize() })) } : {}),
            fields: [
                ...(iconSizes ? ([{ kind: "tamanho", path: "tamanhoIcone", label: "Tamanho do ícone", propriedade: "size", opcoes: iconSizes }] satisfies LandingFieldDef[]) : []),
                {
                    kind: "lista",
                    path: "itens",
                    label: "Cartões",
                    itemLabel: "Cartão",
                    min: cards.min,
                    max: cards.max,
                    campos: [{ kind: "selecao", path: "icone", label: "Ícone", opcoes: icones, opcional: true }, textField("titulo", "Título", 120), textField("texto", "Texto", 400, { multilinha: true })],
                    novoItem: () => ({ id: newLandingId("i"), icone: null, titulo: "Novo cartão", texto: "Descreva o cartão." }),
                },
            ],
            novo: () => ({
                itens: Array.from({ length: Math.min(3, cards.max) }, (_, index) => index + 1).map((n) => ({ id: newLandingId("i"), icone: null, titulo: `Cartão ${n}`, texto: "Descreva o cartão." })),
                ...(iconSizes ? { tamanhoIcone: emptySize() } : {}),
            }),
        },
        {
            tipo: "depoimento",
            label: "Depoimento",
            descricao: "Citação de uma pessoa, com nome e cargo",
            icone: "quote",
            estilo: true,
            aviso: "Use apenas depoimentos reais, com autorização de quem os deu.",
            schema: z.strictObject({ citacao: landingText("a citação", 600), autor: landingText("o nome de quem deu o depoimento", 80), cargo: landingOptionalText(120) }),
            fields: [textField("citacao", "Citação", 600, { multilinha: true }), textField("autor", "Nome", 80), textField("cargo", "Cargo e empresa", 120, { opcional: true })],
            novo: () => ({ citacao: "Escreva aqui o depoimento real.", autor: "Nome da pessoa", cargo: "" }),
        },
        {
            tipo: "separador",
            label: "Separador",
            descricao: "Filete ou espaço entre blocos",
            icone: "separator",
            schema: z.strictObject({ estilo: z.enum(["filete", "espaco"], { error: "Escolha o separador" }) }),
            fields: [
                {
                    kind: "selecao",
                    path: "estilo",
                    label: "Separador",
                    opcoes: [
                        { valor: "filete", label: "Filete" },
                        { valor: "espaco", label: "Só espaço" },
                    ],
                },
            ],
            novo: () => ({ estilo: "filete" }),
        },
        {
            tipo: "destaque",
            label: "Destaque",
            descricao: "Título e texto dentro de uma moldura",
            icone: "highlight",
            estilo: true,
            schema: z.strictObject({ titulo: landingText("o título", 160), texto: landingOptionalText(600) }),
            fields: [textField("titulo", "Título", 160), textField("texto", "Texto", 600, { multilinha: true, opcional: true })],
            novo: () => ({ titulo: "Um destaque", texto: "Explique o destaque em uma ou duas frases." }),
        },
        {
            tipo: "botao",
            label: "Botão",
            descricao: "Botão com link para uma página, âncora, e-mail ou telefone",
            icone: "button",
            schema: z.strictObject({ rotulo: landingText("o texto do botão", 40), href: landingHref, variante: z.enum(["principal", "contorno"], { error: "Escolha o estilo do botão" }), ...(tamanhos.botoes ? { tamanho: buttonSize } : {}) }),
            ...(tamanhos.botoes ? { normalizar: withDefaults(() => ({ tamanho: null })) } : {}),
            fields: [
                textField("rotulo", "Texto do botão", 40),
                { kind: "destino", path: "href", label: "Destino", max: 500 },
                ...(tamanhos.botoes ? [buttonSizeField] : []),
                {
                    kind: "selecao",
                    path: "variante",
                    label: "Estilo",
                    opcoes: [
                        { valor: "principal", label: "Principal" },
                        { valor: "contorno", label: "Contorno" },
                    ],
                },
            ],
            novo: () => ({ rotulo: "Saiba mais", href: "#", variante: "principal", ...(tamanhos.botoes ? { tamanho: null } : {}) }),
        },
        {
            tipo: "botoes-sessao",
            label: "Botão de sessão",
            descricao: "Entrar e criar conta (ou acessar, para quem já entrou)",
            icone: "session",
            sessao: true,
            schema: z.strictObject({
                comecar: landingText("o texto do botão de cadastro", 40),
                entrar: landingText("o texto do botão de entrada", 40),
                acessar: landingText("o texto do botão de acesso", 40),
                mostrarEntrar: z.boolean({ error: "Informe se o botão Entrar aparece" }),
                ...(tamanhos.botoes ? { tamanho: buttonSize } : {}),
            }),
            ...(tamanhos.botoes ? { normalizar: withDefaults(() => ({ tamanho: null })) } : {}),
            fields: [
                textField("comecar", "Texto para criar conta", 40),
                textField("entrar", "Texto para entrar", 40),
                textField("acessar", "Texto para quem já entrou", 40),
                { kind: "booleano", path: "mostrarEntrar", label: "Mostrar o botão Entrar ao lado" },
                ...(tamanhos.botoes ? [buttonSizeField] : []),
            ],
            novo: () => ({ comecar: "Criar conta", entrar: "Entrar", acessar: "Acessar", mostrarEntrar: true, ...(tamanhos.botoes ? { tamanho: null } : {}) }),
        },
        {
            tipo: LANDING_SLOT_TYPE,
            label: "Slot de código",
            descricao: "HTML próprio com classes do Tailwind, renderizado no servidor (indexável)",
            icone: "code",
            schema: z.strictObject({ nome: landingText("o nome do slot", 60), html: z.string({ error: "Código inválido" }).max(LANDING_SLOT_HTML_MAX, `Use no máximo ${LANDING_SLOT_HTML_MAX} caracteres`) }),
            fields: [textField("nome", "Nome do slot", 60), { kind: "codigo", path: "html", label: "Código" }],
            novo: () => ({ nome: "Novo slot", html: "" }),
        },
    ]
    return Object.fromEntries(blocks.map((block) => [block.tipo, block]))
}
