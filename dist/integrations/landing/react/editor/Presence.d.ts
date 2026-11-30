import type { LandingPresenceMember } from "./collaboration";
import type { FrameRects } from "./frame-geometry";
/** Presença no editor: avatares na barra e, dentro da prévia, as travas, as seleções e os cursores dos outros. */
export declare const memberColor: (member: Pick<LandingPresenceMember, "cor">) => string;
/** Avatares de quem está no editor (você por último), com o modo da prévia de cada um quando há cursor. */
export declare function PresenceAvatars(): import("react").JSX.Element | null;
/** Dentro da prévia: travas e seleções dos outros (contorno na cor da pessoa) e os cursores no mesmo modo. */
export declare function RemoteLayer({ rects, scale }: {
    rects: FrameRects;
    scale: number;
}): import("react").JSX.Element | null;
