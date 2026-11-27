import { defineIntegration, type IntegrationDefinition } from "../../core/definition"

/** Integração Storage S3: armazenamento de arquivos em MinIO/S3 compatível. */

export const STORAGE_S3_INTEGRATION_ID = "storage_s3"

export interface StorageS3Values {
    endpoint?: string
    publicEndpoint?: string
    region: string
    bucket: string
    signedUrlExpiresSeconds: number
    accessKey?: string
    secretKey?: string
    [key: string]: unknown
}

export function storageS3Integration(overrides: Partial<Omit<IntegrationDefinition, "id">> = {}): IntegrationDefinition {
    return defineIntegration({
        id: STORAGE_S3_INTEGRATION_ID,
        name: "Storage S3",
        description: "Armazenamento de arquivos em MinIO/S3 compatível",
        defaultEnvironment: "interno",
        streamsDebugOverPusher: true,
        publicFields: [
            { key: "endpoint", label: "Endpoint", kind: "url", required: true },
            {
                key: "publicEndpoint",
                label: "Endpoint público (navegador)",
                kind: "url",
                placeholder: "http://localhost:9000",
                description:
                    "Endereço do storage visto pelo navegador, usado nas URLs assinadas de upload e mídia. Preencha quando o Endpoint for um nome interno (ex.: container Docker). Vazio = usa o Endpoint.",
            },
            { key: "region", label: "Região", kind: "text", defaultValue: "us-east-1", required: true },
            { key: "bucket", label: "Bucket", kind: "text", defaultValue: "default", required: true },
            { key: "signedUrlExpiresSeconds", label: "Expiração da URL assinada", kind: "number", unit: "s", defaultValue: 3600, min: 60, max: 604_800 },
        ],
        secretFields: [
            { key: "accessKey", label: "Access key", required: true },
            { key: "secretKey", label: "Secret key", required: true },
        ],
        ...overrides,
    })
}
