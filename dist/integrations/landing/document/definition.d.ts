import type { ZodType } from "zod";
import type { LandingColumns, LandingFontOption, LandingLayoutMode, LandingPaletteColor, LandingResponsive, LandingSpacingStep, LandingTextStyle } from "./tokens";
/**
 * Documento da Landing Page por blocos (`schemaVersion: 2`, módulo PURO). A página é uma lista de SEÇÕES (topo, início,
 * recursos... e seções livres), cada uma com BLOCOS (título, texto, cartões, slot de código...). O que cada tipo de
 * seção e de bloco aceita vem do KIT do app (`defineLandingModel`); a biblioteca conhece só a forma genérica.
 */
export declare const LANDING_SCHEMA_VERSION = 2;
/** De onde veio o bloco: do conteúdo de fábrica, de uma pessoa ou de um agente de IA (este fica protegido). */
export declare const LANDING_BLOCK_ORIGINS: readonly ["fabrica", "pessoa", "ia"];
export type LandingBlockOrigin = (typeof LANDING_BLOCK_ORIGINS)[number];
export interface LandingBlockSpacing {
    /** Espaço ANTES do bloco (no lugar do espaçamento da seção); `null` = o da seção. */
    antes: LandingResponsive<string>;
    /** Espaço DEPOIS do bloco. */
    depois: LandingResponsive<string>;
}
/** Valor que desliga um efeito (entrada, interação ou laço). */
export declare const LANDING_MOTION_NONE = "nenhuma";
export declare const LANDING_SECTION_TRIGGERS: readonly ["ao-carregar", "ao-entrar-na-tela"];
export type LandingSectionTrigger = (typeof LANDING_SECTION_TRIGGERS)[number];
export declare const LANDING_SECTION_TRIGGER_LABELS: Record<LandingSectionTrigger, string>;
export declare const LANDING_SECTION_SEQUENCES: readonly ["escalonada", "juntos", "nenhuma"];
export type LandingSectionSequence = (typeof LANDING_SECTION_SEQUENCES)[number];
export declare const LANDING_SECTION_SEQUENCE_LABELS: Record<LandingSectionSequence, string>;
/** Movimento da página inteira. `null` = padrão do componente. */
export interface LandingPageMotion {
    /** `false` desliga todas as animações da página. */
    ativo: boolean | null;
    /** Rolagem suave ao clicar nas âncoras. */
    rolagemSuave: boolean | null;
}
/** Movimento de uma seção. `null` = padrão do componente. */
export interface LandingSectionMotion {
    gatilho: LandingSectionTrigger | null;
    sequencia: LandingSectionSequence | null;
    /** Token de `movimentos.intervalos` (tempo entre um bloco e o seguinte). */
    intervalo: string | null;
    /** Movimento dos ornamentos da seção (filetes, molduras...). */
    detalhes: boolean | null;
}
/** Movimento de um bloco. `null` = padrão do componente; `"nenhuma"` desliga o efeito. */
export interface LandingBlockMotion {
    entrada: string | null;
    duracao: string | null;
    atraso: string | null;
    detalhes: boolean | null;
    interacao: string | null;
    laco: string | null;
}
export declare const LANDING_PAGE_MOTION_FIELDS: readonly ["ativo", "rolagemSuave"];
export declare const LANDING_SECTION_MOTION_FIELDS: readonly ["gatilho", "sequencia", "intervalo", "detalhes"];
export declare const LANDING_BLOCK_MOTION_FIELDS: readonly ["entrada", "duracao", "atraso", "detalhes", "interacao", "laco"];
export declare const emptyPageMotion: () => LandingPageMotion;
export declare const emptySectionMotion: () => LandingSectionMotion;
export declare const emptyBlockMotion: () => LandingBlockMotion;
/** Efeito do catálogo (entrada, interação ou laço). `blocos`: só cabe nesses tipos de bloco (padrão: em qualquer um que aceite o grupo). */
export interface LandingMotionEffect {
    token: string;
    label: string;
    descricao?: string;
    blocos?: readonly string[];
}
/** Tempo do catálogo (duração, atraso ou intervalo). */
export interface LandingMotionTiming {
    token: string;
    ms: number;
}
/** Catálogo de movimento do kit: o editor, o schema, o MCP e os agentes só aceitam estes valores. */
export interface LandingMotionCatalog {
    entradas: readonly LandingMotionEffect[];
    duracoes: readonly LandingMotionTiming[];
    atrasos: readonly LandingMotionTiming[];
    intervalos: readonly LandingMotionTiming[];
    interacoes: readonly LandingMotionEffect[];
    lacos: readonly LandingMotionEffect[];
    /** Regras da marca para o movimento (texto para os agentes e o guia do MCP). */
    regras?: readonly string[];
}
export interface LandingBlock {
    id: string;
    tipo: string;
    origem: LandingBlockOrigin;
    conteudo: Record<string, unknown>;
    estilo: LandingTextStyle;
    espacamento: LandingBlockSpacing;
    /** Colunas ocupadas numa seção em grade. */
    colunas: LandingResponsive<LandingColumns>;
    /** Movimento do bloco (ausente = tudo no padrão). */
    movimento?: LandingBlockMotion;
}
export interface LandingSectionSpacing {
    /** Respiro de cima e de baixo da seção (`null` = o do componente). */
    topo: LandingResponsive<string>;
    base: LandingResponsive<string>;
    /** Espaço entre os blocos (`null` = o do componente). */
    gap: LandingResponsive<string>;
}
export interface LandingSectionLayout {
    modo: LandingLayoutMode;
    colunas: LandingResponsive<LandingColumns>;
}
export interface LandingSection {
    id: string;
    tipo: string;
    visivel: boolean;
    /** Nome no menu do topo (seções com âncora). */
    rotuloMenu: string | null;
    layout: LandingSectionLayout;
    espacamento: LandingSectionSpacing;
    blocos: LandingBlock[];
    /** Movimento da seção (ausente = tudo no padrão). */
    movimento?: LandingSectionMotion;
}
export interface LandingSeo {
    titulo: string;
    descricao: string;
}
export interface LandingDocument {
    schemaVersion: typeof LANDING_SCHEMA_VERSION;
    seo: LandingSeo;
    secoes: LandingSection[];
    /** Movimento da página (ausente = tudo no padrão). */
    movimento?: LandingPageMotion;
}
interface FieldBase {
    /** Caminho dentro do `conteudo` (ou do item, dentro de uma lista). */
    path: string;
    label: string;
}
export type LandingFieldDef = (FieldBase & {
    kind: "texto";
    max: number;
    multilinha?: boolean;
    opcional?: boolean;
}) | (FieldBase & {
    kind: "selecao";
    opcoes: readonly {
        valor: string;
        label: string;
    }[];
    opcional?: boolean;
}) | (FieldBase & {
    kind: "booleano";
}) | (FieldBase & {
    kind: "url";
    max: number;
}) | (FieldBase & {
    kind: "imagem";
}) | (FieldBase & {
    kind: "codigo";
}) | (FieldBase & {
    kind: "lista";
    itemLabel: string;
    min: number;
    max: number;
    campos: readonly LandingFieldDef[];
    novoItem: () => Record<string, unknown>;
})
/**
 * Tamanho por token, com valor por modo (`{ base, lg }`, `null` = padrão): vira a classe `{propriedade}-{token}`
 * (`h-600`, `lg:w-1/2`). `opcoesPorSecao` limita os passos num tipo de seção; `arrastavel` mostra a alça na prévia.
 */
 | (FieldBase & {
    kind: "tamanho";
    propriedade: string;
    opcoes: readonly LandingSizeOption[];
    opcoesPorSecao?: Readonly<Record<string, readonly string[]>>;
    arrastavel?: "vertical" | "horizontal";
})
/** Destino de um link: uma seção da página (`#id`) ou um endereço (mesmas regras do `landingHref`). */
 | (FieldBase & {
    kind: "destino";
    max: number;
});
/** Passo de tamanho: `px` (altura/largura fixa) ou `fracao` (parte da largura disponível, 0 a 1). */
export interface LandingSizeOption {
    token: string;
    label: string;
    px?: number;
    fracao?: number;
}
/** Ícone do bloco na biblioteca (nomes do lucide-react mapeados no editor). */
export declare const LANDING_LIBRARY_ICONS: readonly ["heading", "text", "image", "list", "cards", "quote", "separator", "highlight", "button", "session", "code", "logo", "menu", "theme", "links", "sparkles"];
export type LandingLibraryIcon = (typeof LANDING_LIBRARY_ICONS)[number];
export interface LandingBlockTypeModel<C = Record<string, unknown>> {
    tipo: string;
    label: string;
    descricao: string;
    icone: LandingLibraryIcon;
    /** Conteúdo do bloco (estrito, sem `.default()`): o mesmo na tela, na API e para os agentes. */
    schema: ZodType<C>;
    fields: readonly LandingFieldDef[];
    /** Conteúdo inicial ao adicionar pela biblioteca; sem ele, o bloco não aparece na biblioteca. */
    novo?: () => C;
    /** Aceita fonte, cor, peso, tamanho, altura de linha e alinhamento. */
    estilo?: boolean;
    /** O conteúdo não é editável aqui (ex.: logo, que vem do Tema); a frase explica por quê. */
    somenteLeitura?: string;
    /** Botão de sessão (entrar/cadastrar): remover o último avisa que a página fica sem acesso ao login. */
    sessao?: boolean;
    /** Aviso exibido na biblioteca e no painel (ex.: depoimento precisa ser real). */
    aviso?: string;
    /** Só cabe nestes tipos de seção (padrão: em qualquer uma). */
    secoes?: readonly string[];
    /** No máximo um na página inteira (a biblioteca o esconde enquanto houver um). */
    unico?: boolean;
    /** Completa o conteúdo gravado num formato anterior do bloco (leitura; idempotente). */
    normalizar?(conteudo: Record<string, unknown>): Record<string, unknown>;
    /**
     * Movimento que o bloco aceita (com `movimentos` no kit). `entrada` vale por padrão; `interacao` e `laco` só se
     * declarados; `detalhes` é o rótulo do movimento dos ornamentos do bloco.
     */
    movimento?: {
        entrada?: boolean;
        interacao?: boolean;
        laco?: boolean;
        detalhes?: string;
    };
}
export interface LandingSectionTypeModel {
    tipo: string;
    label: string;
    descricao: string;
    /** Não pode ser removida nem escondida. */
    obrigatoria?: boolean;
    /** Posição fixa: sempre a primeira ou a última. */
    posicao?: "primeira" | "ultima";
    /** No máximo uma na página. */
    unica?: boolean;
    /** Tem âncora e nome no menu do topo. */
    menu?: boolean;
    /** Blocos aceitos (padrão: os da biblioteca e os que se declaram para esta seção). */
    blocos?: readonly string[];
    /** O componente posiciona cada bloco (topo, rodapé): o invólucro não ocupa a largura toda nem recebe o espaço da seção. */
    arranjoProprio?: boolean;
    /** Nova seção desse tipo (biblioteca: readicionar uma seção de fábrica ou criar uma livre). */
    nova: () => LandingSection;
    /** Movimento da seção (com `movimentos` no kit): `detalhes` é o rótulo do movimento dos ornamentos dela. */
    movimento?: {
        detalhes?: string;
    };
}
/** Problema de regra da página (caminho no documento e a mensagem para a pessoa). */
export interface LandingKitProblem {
    path: (string | number)[];
    message: string;
}
export interface LandingKitLimits {
    seoTitulo: number;
    seoDescricao: number;
    rotuloMenu: number;
    secoes: number;
    blocosPorSecao: number;
    notas: number;
}
/** Modelo do kit do app (PURO: servidor e navegador). As telas e o visual ficam no `LandingKitView`. */
export interface LandingKitModel {
    secoes: Readonly<Record<string, LandingSectionTypeModel>>;
    blocos: Readonly<Record<string, LandingBlockTypeModel>>;
    espacamentos: readonly LandingSpacingStep[];
    cores: readonly LandingPaletteColor[];
    fontes: readonly LandingFontOption[];
    limites: LandingKitLimits;
    /** Conteúdo de fábrica (vale sem publicação e é o "Padrão" de espaçamentos). */
    fabrica: LandingDocument;
    /** Converte um conteúdo gravado em versão antiga para o documento atual (`null` = não reconhecido). */
    migrar?(stored: unknown): LandingDocument | null;
    /**
     * Completa um documento `schemaVersion: 2` gravado num formato anterior do kit (leitura de versões e do rascunho),
     * depois do `normalizar` de cada bloco. Idempotente; recebe uma cópia.
     */
    normalizar?(doc: LandingDocument): LandingDocument;
    /**
     * Menu do topo como uma lista editável (bloco `bloco`, campo de lista `campo`): a aba Página mostra "Itens do menu",
     * toda seção ganha âncora e o nome da seção deixa de ser obrigatório.
     */
    menu?: {
        bloco: string;
        campo: string;
    };
    /** Regras extras do kit (impedem gravar e publicar). */
    problemas?(doc: LandingDocument): LandingKitProblem[];
    /** Avisos extras do kit (não impedem publicar). */
    avisos?(doc: LandingDocument): string[];
    /** Catálogo de movimento: com ele, página, seções e blocos ganham `movimento` editável. */
    movimentos?: LandingMotionCatalog;
}
export declare function defineLandingModel(model: LandingKitModel): LandingKitModel;
export declare const LANDING_SLOT_TYPE = "slot";
export declare const LANDING_FREE_SECTION_TYPE = "livre";
export {};
