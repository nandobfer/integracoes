import { type Model } from "mongoose";
import type { LandingCssStore } from "./css";
import type { LandingDraftStore, StoredLandingDraft } from "./editor";
import type { LandingLockStore, StoredLandingLock } from "./locks";
import type { LandingFileStore, StoredLandingFile } from "./files";
import type { LandingAiStore, StoredLandingAiProposal } from "./ai";
import type { LandingAiConversationMessage, LandingAiProposalStatus } from "../editor-contract";
interface DraftDoc extends StoredLandingDraft {
    _id: string;
}
interface CssDoc {
    hash: string;
    css: string;
    criadoEm: Date;
}
interface ConversationDoc {
    por: string;
    mensagens: LandingAiConversationMessage[];
}
export declare const LandingDraftModel: Model<DraftDoc>;
export declare const LandingLockModel: Model<StoredLandingLock>;
export declare const LandingFileModel: Model<StoredLandingFile>;
export declare const LandingAiProposalModel: Model<StoredLandingAiProposal>;
export declare const LandingAiConversationModel: Model<ConversationDoc>;
export declare const LandingCssModel: Model<CssDoc>;
export declare function mongooseLandingDraftStore(): LandingDraftStore;
export declare function mongooseLandingCssStore(): LandingCssStore;
export declare function mongooseLandingLockStore(): LandingLockStore;
/** Registros dos arquivos em `landing_files`; o conteúdo fica no armazenamento do app (`put`/`get`, ex.: S3). */
export declare function mongooseLandingFileStore(content: Pick<LandingFileStore, "put" | "get" | "convertToPdf">): LandingFileStore;
/** Propostas que o editor mostra: em andamento, prontas, aplicadas (para desfazer) e com erro (até quem pediu fechar). */
export declare const LANDING_AI_OPEN_STATUSES: LandingAiProposalStatus[];
/** Propostas e conversas dos agentes (`landing_ai_proposals`, `landing_ai_conversations`). */
export declare function mongooseLandingAiStore(): LandingAiStore;
export {};
