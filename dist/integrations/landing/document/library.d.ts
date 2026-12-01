import { z } from "zod";
import { type LandingBlockTypeModel, type LandingSizeOption } from "./definition";
/**
 * Blocos genéricos da biblioteca do editor (título, texto, imagem, lista, cartões, depoimento, separador, destaque,
 * botão, botão de sessão e slot de código), com schemas estritos (sem `.default()`) e os campos do painel. O app só
 * informa os ícones dos cartões e, se quiser, troca o visual de cada um no kit.
 */
export declare const landingText: (label: string, max: number) => z.ZodString;
export declare const landingOptionalText: (max: number) => z.ZodString;
export declare const landingItemId: z.ZodString;
/** Link de botão: endereço `https://`/`http://`, caminho do site (`/…`), âncora (`#…`), `mailto:` ou `tel:`. */
export declare const landingHref: z.ZodString;
/** Imagem: endereço `https://` ou arquivo enviado (`/api/landing/imagens/<id>`). */
export declare const landingImageSrc: z.ZodString;
/** Tamanho por token com valor por modo (`{ base, lg }`, `null` = padrão do componente). */
export declare const landingSize: (options: readonly Pick<LandingSizeOption, "token">[], label?: string) => z.ZodObject<{
    base: z.ZodNullable<z.ZodEnum<{
        [x: string]: string;
    }>>;
    lg: z.ZodNullable<z.ZodEnum<{
        [x: string]: string;
    }>>;
}, z.core.$strict>;
export declare const LANDING_BUTTON_SIZES: readonly [{
    readonly valor: "pequeno";
    readonly label: "Pequeno";
}, {
    readonly valor: "medio";
    readonly label: "Médio";
}, {
    readonly valor: "grande";
    readonly label: "Grande";
}];
export declare const LANDING_IMAGE_ALIGNS: readonly [{
    readonly valor: "esquerda";
    readonly label: "À esquerda";
}, {
    readonly valor: "centro";
    readonly label: "Ao centro";
}, {
    readonly valor: "direita";
    readonly label: "À direita";
}];
export declare const LANDING_SLOT_HTML_MAX = 20000;
export declare const LANDING_LIST_MAX = 12;
export interface LandingIconOption {
    valor: string;
    label: string;
}
export interface LandingLibraryOptions {
    /** Ícones aceitos nos cartões (o app mapeia cada valor para um componente). */
    icones: readonly LandingIconOption[];
    /** Mínimo e máximo de itens das listas e dos cartões (padrão: 1 a 12). */
    limites?: {
        lista?: {
            min: number;
            max: number;
        };
        cartoes?: {
            min: number;
            max: number;
        };
    };
    /**
     * Controles de tamanho (opcionais; sem eles os blocos ficam como antes): largura da imagem (classe `w-{token}`,
     * com alinhamento), tamanho dos botões (Pequeno/Médio/Grande) e o quadro do ícone dos cartões (`size-{token}`).
     */
    tamanhos?: {
        imagem?: readonly LandingSizeOption[];
        botoes?: boolean;
        iconeCartoes?: readonly LandingSizeOption[];
    };
}
/** Os blocos da biblioteca, por tipo. */
export declare function landingLibraryBlocks({ icones, limites, tamanhos }: LandingLibraryOptions): Record<string, LandingBlockTypeModel>;
