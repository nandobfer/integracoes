import type { ComponentType } from "react";
import { type LandingBlockRenderProps } from "./render";
/**
 * Visual PADRÃO dos blocos da biblioteca, só com utilitários do Tailwind e tokens do tema. O app troca qualquer um
 * no kit (`blocks: { ...landingDefaultBlockViews, titulo: MeuTitulo }`).
 */
/** Destinos dos botões de sessão, decididos pelo app (sessão lida no servidor). */
export interface LandingSessionLinks {
    entrou: boolean;
    /** Cadastro (ou a entrada, com o cadastro fechado). */
    cadastro: string;
    entrada: string;
    app: string;
}
export declare const sessionLinksOf: (context: unknown) => LandingSessionLinks;
export declare const landingDefaultBlockViews: Readonly<Record<string, ComponentType<LandingBlockRenderProps<unknown>>>>;
