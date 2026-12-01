import { type LandingEditorClientOptions } from "./controller";
/** Elemento do evento. Sem `instanceof`: os nós da prévia são de OUTRA janela (o iframe), com outras classes `Element`. */
export declare const eventElement: (target: EventTarget | null) => Element | null;
/** Esqueleto com a forma da página (topo, início e três cartões) enquanto a prévia carrega. */
export declare function LandingPreviewSkeleton(): import("react").JSX.Element;
/**
 * Altura mínima do editor (px): vale só quando a área visível da página é menor que isso (aí a página rola). Abaixo
 * de `lg`, cabeçalho do celular e título da integração deixam menos de 560 px úteis num aparelho comum.
 */
export declare const LANDING_EDITOR_MIN_HEIGHT: {
    readonly base: 400;
    readonly lg: 560;
};
/** Tela do editor (estado do servidor → provider → layout), com carregando, erro e "Tentar novamente". */
export declare function LandingEditorScreen({ options }: {
    options: LandingEditorClientOptions<unknown>;
}): import("react").JSX.Element;
