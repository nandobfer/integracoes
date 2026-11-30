import { type ReactNode } from "react";
import { type LandingZoom } from "./PreviewFrame";
export declare function stepZoom(zoom: LandingZoom, scale: number, direction: 1 | -1): LandingZoom;
export declare function SaveIndicator(): import("react").JSX.Element | null;
export declare function Toolbar({ scale, fullscreen, onFullscreen, onPublish, onDiscard, presence }: {
    scale: number;
    fullscreen: boolean;
    onFullscreen(): void;
    onPublish(): void;
    onDiscard(): void;
    presence?: ReactNode;
}): import("react").JSX.Element;
