import { IntegrationDefinition } from '../../core/definition.js';
import '../../core/crons.js';
import '../../core/schedule.js';
import '../../core/fields.js';

/** Integração Storage S3: armazenamento de arquivos em MinIO/S3 compatível. */
declare const STORAGE_S3_INTEGRATION_ID = "storage_s3";
interface StorageS3Values {
    endpoint?: string;
    publicEndpoint?: string;
    region: string;
    bucket: string;
    signedUrlExpiresSeconds: number;
    accessKey?: string;
    secretKey?: string;
    [key: string]: unknown;
}
declare function storageS3Integration(overrides?: Partial<Omit<IntegrationDefinition, "id">>): IntegrationDefinition;

export { STORAGE_S3_INTEGRATION_ID, type StorageS3Values, storageS3Integration };
