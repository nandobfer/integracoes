import type { Dispatch, SetStateAction } from "react";
import { type Draft } from "./draft";
interface GeneralCardProps {
    draft: Draft;
    setDraft: Dispatch<SetStateAction<Draft>>;
    readOnly?: boolean;
}
/** Card "Geral": ambiente e modo debug. */
export declare function GeneralCard({ draft, setDraft, readOnly }: GeneralCardProps): import("react").JSX.Element;
export {};
