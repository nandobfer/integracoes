import { type Model } from "mongoose";
import type { LandingCssStore } from "./css";
import type { LandingDraftStore, StoredLandingDraft } from "./editor";
import type { LandingLockStore, StoredLandingLock } from "./locks";
import type { LandingFileStore, StoredLandingFile } from "./files";
interface DraftDoc extends StoredLandingDraft {
    _id: string;
}
interface CssDoc {
    hash: string;
    css: string;
    criadoEm: Date;
}
export declare const LandingDraftModel: Model<DraftDoc>;
export declare const LandingLockModel: Model<StoredLandingLock>;
export declare const LandingFileModel: Model<StoredLandingFile>;
export declare const LandingCssModel: Model<CssDoc>;
export declare function mongooseLandingDraftStore(): LandingDraftStore;
export declare function mongooseLandingCssStore(): LandingCssStore;
export declare function mongooseLandingLockStore(): LandingLockStore;
/** Registros dos arquivos em `landing_files`; o conteúdo fica no armazenamento do app (`put`/`get`, ex.: S3). */
export declare function mongooseLandingFileStore(content: Pick<LandingFileStore, "put" | "get" | "convertToPdf">): LandingFileStore;
export {};
