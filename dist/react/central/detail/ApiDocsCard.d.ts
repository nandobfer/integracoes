import type { Dispatch, SetStateAction } from "react";
import type { IntegrationDetailDto } from "../../../core/dto";
import { type Draft } from "./draft";
interface ApiDocsCardProps {
    data: IntegrationDetailDto;
    draft: Draft;
    setDraft: Dispatch<SetStateAction<Draft>>;
    dirty: boolean;
    readOnly?: boolean;
    /** Pode abrir o explorador (padrão: sim). */
    canExplore?: boolean;
    onExplore: () => void;
}
/** Card "Documentação da API": URL do Swagger e entrada para o explorador. */
export declare function ApiDocsCard({ data, draft, setDraft, dirty, readOnly, canExplore, onExplore }: ApiDocsCardProps): import("react").JSX.Element;
export {};
