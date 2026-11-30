import { z } from "zod";
import { type LandingBlockTypeModel } from "./model";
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
/** Imagem: endereço `https://` ou arquivo enviado (`/api/integrations/landing/imagens/<id>`). */
export declare const landingImageSrc: z.ZodString;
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
}
/** Os blocos da biblioteca, por tipo. */
export declare function landingLibraryBlocks({ icones, limites }: LandingLibraryOptions): Record<string, LandingBlockTypeModel>;
