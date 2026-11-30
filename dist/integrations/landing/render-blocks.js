"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { cn } from "../../react/lib/utils.js";
import { LandingText } from "./render.js";
export const sessionLinksOf = (context) => {
    const links = context?.sessao;
    return links ?? { entrou: false, cadastro: "/sign-up", entrada: "/sign-in", app: "/" };
};
const str = (value) => (typeof value === "string" ? value : "");
const items = (value) => (Array.isArray(value) ? value : []);
function Heading({ block, textClassName }) {
    const level = block.conteudo.nivel === "h3" ? "h3" : "h2";
    return _jsx(LandingText, { as: level, field: "texto", value: str(block.conteudo.texto), className: cn(level === "h2" ? "text-3xl font-semibold" : "text-xl font-semibold", "text-balance text-foreground", textClassName) });
}
function Paragraphs({ block, textClassName }) {
    return _jsx(LandingText, { as: "p", field: "texto", value: str(block.conteudo.texto), className: cn("whitespace-pre-line text-pretty text-muted-foreground", textClassName) });
}
function Picture({ block }) {
    return (_jsxs("figure", { className: "flex flex-col gap-2", children: [_jsx("img", { src: str(block.conteudo.src), alt: str(block.conteudo.alt), className: "h-auto w-full rounded-md", loading: "lazy" }), str(block.conteudo.legenda) && _jsx(LandingText, { as: "figcaption", field: "legenda", value: str(block.conteudo.legenda), className: "text-sm text-muted-foreground" })] }));
}
function List({ block, textClassName }) {
    const style = str(block.conteudo.estilo);
    const Tag = style === "marcadores" ? "ul" : "ol";
    return (_jsx(Tag, { className: cn("flex flex-col gap-3", style === "marcadores" && "list-disc pl-6", style === "numerada" && "list-decimal pl-6", style === "passos" && "grid gap-6 md:grid-cols-3"), children: items(block.conteudo.itens).map((item, index) => (_jsxs("li", { className: cn(style === "passos" && "flex flex-col items-center gap-2 text-center"), children: [style === "passos" && _jsx("span", { className: "inline-flex size-10 items-center justify-center rounded-full border border-primary text-primary", children: index + 1 }), item.titulo ? _jsx(LandingText, { as: "strong", field: `itens.#${item.id}.titulo`, value: item.titulo, className: cn("block text-foreground", textClassName) }) : null, _jsx(LandingText, { as: "span", field: `itens.#${item.id}.texto`, value: item.texto, className: "text-muted-foreground" })] }, item.id))) }));
}
function Cards({ block, textClassName }) {
    return (_jsx("ul", { className: "grid gap-6 sm:grid-cols-2 lg:grid-cols-3", children: items(block.conteudo.itens).map((item) => (_jsxs("li", { className: "flex flex-col gap-2 rounded-md border bg-card p-6 text-card-foreground", children: [_jsx(LandingText, { as: "h3", field: `itens.#${item.id}.titulo`, value: str(item.titulo), className: cn("text-lg font-semibold", textClassName) }), _jsx(LandingText, { as: "p", field: `itens.#${item.id}.texto`, value: item.texto, className: "text-sm text-muted-foreground" })] }, item.id))) }));
}
function Testimonial({ block, textClassName }) {
    return (_jsxs("figure", { className: "flex flex-col gap-3 border-l-2 border-primary pl-4", children: [_jsx("blockquote", { children: _jsx(LandingText, { as: "p", field: "citacao", value: str(block.conteudo.citacao), className: cn("text-lg italic text-foreground", textClassName) }) }), _jsxs("figcaption", { className: "text-sm text-muted-foreground", children: [_jsx(LandingText, { field: "autor", value: str(block.conteudo.autor), className: "font-semibold text-foreground" }), str(block.conteudo.cargo) && (_jsxs(_Fragment, { children: [" · ", _jsx(LandingText, { field: "cargo", value: str(block.conteudo.cargo) })] }))] })] }));
}
function Separator({ block }) {
    return block.conteudo.estilo === "espaco" ? _jsx("div", { "aria-hidden": true, className: "h-8" }) : _jsx("hr", { className: "border-border" });
}
function Highlight({ block, textClassName }) {
    return (_jsxs("aside", { className: "flex flex-col gap-2 rounded-md border border-primary/40 p-6", children: [_jsx(LandingText, { as: "p", field: "titulo", value: str(block.conteudo.titulo), className: cn("text-xl font-semibold text-foreground", textClassName) }), str(block.conteudo.texto) && _jsx(LandingText, { as: "p", field: "texto", value: str(block.conteudo.texto), className: "text-muted-foreground" })] }));
}
const buttonClass = (variant) => cn("inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium", variant === "contorno" ? "border border-primary text-primary" : "bg-primary text-primary-foreground");
function LinkButton({ block }) {
    return (_jsx("a", { href: str(block.conteudo.href), className: buttonClass(str(block.conteudo.variante)), children: _jsx(LandingText, { field: "rotulo", value: str(block.conteudo.rotulo) }) }));
}
function SessionButtons({ block, context }) {
    const links = sessionLinksOf(context);
    if (links.entrou)
        return (_jsx("div", { className: "flex flex-wrap gap-3", children: _jsx("a", { href: links.app, className: buttonClass("principal"), children: _jsx(LandingText, { field: "acessar", value: str(block.conteudo.acessar) }) }) }));
    return (_jsxs("div", { className: "flex flex-wrap gap-3", children: [_jsx("a", { href: links.cadastro, className: buttonClass("principal"), children: _jsx(LandingText, { field: "comecar", value: str(block.conteudo.comecar) }) }), block.conteudo.mostrarEntrar === true && (_jsx("a", { href: links.entrada, className: buttonClass("contorno"), children: _jsx(LandingText, { field: "entrar", value: str(block.conteudo.entrar) }) }))] }));
}
export const landingDefaultBlockViews = {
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
};
