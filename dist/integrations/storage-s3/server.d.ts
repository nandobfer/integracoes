import { type IntegrationServerAdapter } from "../../server/adapter";
import { type IntegrationTester } from "../../server/tester";
/** Servidor da integração Storage S3: o cliente (`./client`), o teste de conexão e o adaptador. */
export { storageErrorInfo, getSignedUrlExpiresIn, uploadFile, getFileUrl, getUploadUrl, getFileStream, getFileObject, copyFile, deleteFile, headFile, checkBucket } from "./client";
export type { SignedUrlAudience, StorageErrorInfo, StorageErrorKind, StoredFile } from "./client";
export declare const testStorage: IntegrationTester;
export declare function storageS3Server(extension?: Omit<IntegrationServerAdapter, "id" | "kind">): IntegrationServerAdapter;
