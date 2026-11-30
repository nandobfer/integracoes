import type { LandingDocument, LandingKitModel } from "../document/definition";
import type { LandingOp } from "../document/ops";
export declare function describeLandingOps(model: LandingKitModel, before: LandingDocument, ops: readonly LandingOp[]): string;
