"use client"

import type { ComponentType } from "react"
import { cn } from "../../react/lib/utils"
import { LandingText, type LandingBlockRenderProps } from "./render"

/**
 * Visual PADRÃO dos blocos da biblioteca, só com utilitários do Tailwind e tokens do tema. O app troca qualquer um
 * no kit (`blocks: { ...landingDefaultBlockViews, titulo: MeuTitulo }`).
 */

/** Destinos dos botões de sessão, decididos pelo app (sessão lida no servidor). */
export interface LandingSessionLinks {
    entrou: boolean
    /** Cadastro (ou a entrada, com o cadastro fechado). */
    cadastro: string
    entrada: string
    app: string
}

export const sessionLinksOf = (context: unknown): LandingSessionLinks => {
    const links = (context as { sessao?: LandingSessionLinks } | null)?.sessao
    return links ?? { entrou: false, cadastro: "/sign-up", entrada: "/sign-in", app: "/" }
}

type Props = LandingBlockRenderProps<unknown>
const str = (value: unknown) => (typeof value === "string" ? value : "")
type Item = { id: string; titulo?: string; texto: string; icone?: string | null }
const items = (value: unknown) => (Array.isArray(value) ? (value as Item[]) : [])

function Heading({ block, textClassName }: Props) {
    const level = block.conteudo.nivel === "h3" ? "h3" : "h2"
    return <LandingText as={level} field="texto" value={str(block.conteudo.texto)} className={cn(level === "h2" ? "text-3xl font-semibold" : "text-xl font-semibold", "text-balance text-foreground", textClassName)} />
}

function Paragraphs({ block, textClassName }: Props) {
    return <LandingText as="p" field="texto" value={str(block.conteudo.texto)} className={cn("whitespace-pre-line text-pretty text-muted-foreground", textClassName)} />
}

function Picture({ block }: Props) {
    return (
        <figure className="flex flex-col gap-2">
            <img src={str(block.conteudo.src)} alt={str(block.conteudo.alt)} className="h-auto w-full rounded-md" loading="lazy" />
            {str(block.conteudo.legenda) && <LandingText as="figcaption" field="legenda" value={str(block.conteudo.legenda)} className="text-sm text-muted-foreground" />}
        </figure>
    )
}

function List({ block, textClassName }: Props) {
    const style = str(block.conteudo.estilo)
    const Tag = style === "marcadores" ? "ul" : "ol"
    return (
        <Tag className={cn("flex flex-col gap-3", style === "marcadores" && "list-disc pl-6", style === "numerada" && "list-decimal pl-6", style === "passos" && "grid gap-6 md:grid-cols-3")}>
            {items(block.conteudo.itens).map((item, index) => (
                <li key={item.id} className={cn(style === "passos" && "flex flex-col items-center gap-2 text-center")}>
                    {style === "passos" && <span className="inline-flex size-10 items-center justify-center rounded-full border border-primary text-primary">{index + 1}</span>}
                    {item.titulo ? <LandingText as="strong" field={`itens.#${item.id}.titulo`} value={item.titulo} className={cn("block text-foreground", textClassName)} /> : null}
                    <LandingText as="span" field={`itens.#${item.id}.texto`} value={item.texto} className="text-muted-foreground" />
                </li>
            ))}
        </Tag>
    )
}

function Cards({ block, textClassName }: Props) {
    return (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items(block.conteudo.itens).map((item) => (
                <li key={item.id} className="flex flex-col gap-2 rounded-md border bg-card p-6 text-card-foreground">
                    <LandingText as="h3" field={`itens.#${item.id}.titulo`} value={str(item.titulo)} className={cn("text-lg font-semibold", textClassName)} />
                    <LandingText as="p" field={`itens.#${item.id}.texto`} value={item.texto} className="text-sm text-muted-foreground" />
                </li>
            ))}
        </ul>
    )
}

function Testimonial({ block, textClassName }: Props) {
    return (
        <figure className="flex flex-col gap-3 border-l-2 border-primary pl-4">
            <blockquote>
                <LandingText as="p" field="citacao" value={str(block.conteudo.citacao)} className={cn("text-lg italic text-foreground", textClassName)} />
            </blockquote>
            <figcaption className="text-sm text-muted-foreground">
                <LandingText field="autor" value={str(block.conteudo.autor)} className="font-semibold text-foreground" />
                {str(block.conteudo.cargo) && (
                    <>
                        {" · "}
                        <LandingText field="cargo" value={str(block.conteudo.cargo)} />
                    </>
                )}
            </figcaption>
        </figure>
    )
}

function Separator({ block }: Props) {
    return block.conteudo.estilo === "espaco" ? <div aria-hidden className="h-8" /> : <hr className="border-border" />
}

function Highlight({ block, textClassName }: Props) {
    return (
        <aside className="flex flex-col gap-2 rounded-md border border-primary/40 p-6">
            <LandingText as="p" field="titulo" value={str(block.conteudo.titulo)} className={cn("text-xl font-semibold text-foreground", textClassName)} />
            {str(block.conteudo.texto) && <LandingText as="p" field="texto" value={str(block.conteudo.texto)} className="text-muted-foreground" />}
        </aside>
    )
}

const buttonClass = (variant: string) =>
    cn("inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium", variant === "contorno" ? "border border-primary text-primary" : "bg-primary text-primary-foreground")

function LinkButton({ block }: Props) {
    return (
        <a href={str(block.conteudo.href)} className={buttonClass(str(block.conteudo.variante))}>
            <LandingText field="rotulo" value={str(block.conteudo.rotulo)} />
        </a>
    )
}

function SessionButtons({ block, context }: Props) {
    const links = sessionLinksOf(context)
    if (links.entrou)
        return (
            <div className="flex flex-wrap gap-3">
                <a href={links.app} className={buttonClass("principal")}>
                    <LandingText field="acessar" value={str(block.conteudo.acessar)} />
                </a>
            </div>
        )
    return (
        <div className="flex flex-wrap gap-3">
            <a href={links.cadastro} className={buttonClass("principal")}>
                <LandingText field="comecar" value={str(block.conteudo.comecar)} />
            </a>
            {block.conteudo.mostrarEntrar === true && (
                <a href={links.entrada} className={buttonClass("contorno")}>
                    <LandingText field="entrar" value={str(block.conteudo.entrar)} />
                </a>
            )}
        </div>
    )
}

export const landingDefaultBlockViews: Readonly<Record<string, ComponentType<LandingBlockRenderProps<unknown>>>> = {
    titulo: Heading,
    texto: Paragraphs,
    imagem: Picture,
    lista: List,
    cartoes: Cards,
    depoimento: Testimonial,
    separador: Separator,
    destaque: Highlight,
    botao: LinkButton,
    "botoes-sessao": SessionButtons,
}
