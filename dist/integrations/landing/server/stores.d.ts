import { type Model } from "mongoose";
import type { LandingCssStore } from "./css";
import type { LandingDraftStore, StoredLandingDraft } from "./editor";
interface DraftDoc extends StoredLandingDraft {
    _id: string;
}
interface CssDoc {
    hash: string;
    css: string;
    criadoEm: Date;
}
export declare const LandingDraftModel: Model<DraftDoc>;
export declare const LandingCssModel: Model<CssDoc>;
export declare function mongooseLandingDraftStore(): LandingDraftStore;
export declare function mongooseLandingCssStore(): LandingCssStore;
export {};
