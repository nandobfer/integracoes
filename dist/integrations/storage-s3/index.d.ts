import { type IntegrationDefinition } from "../../core/definition";
/** Integração Storage S3: armazenamento de arquivos em MinIO/S3 compatível. */
export declare const STORAGE_S3_INTEGRATION_ID = "storage_s3";
export interface StorageS3Values {
    endpoint?: string;
    publicEndpoint?: string;
    region: string;
    bucket: string;
    signedUrlExpiresSeconds: number;
    accessKey?: string;
    secretKey?: string;
    [key: string]: unknown;
}
export declare function storageS3Integration(overrides?: Partial<Omit<IntegrationDefinition, "id">>): IntegrationDefinition;
