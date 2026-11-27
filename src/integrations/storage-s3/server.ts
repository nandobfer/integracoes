import { defineIntegrationServer, type IntegrationServerAdapter } from "../../server/adapter"
import { describeFetchError, fail, type IntegrationTester } from "../../server/tester"
import { getIntegrationConfig } from "../../server/config"
import { checkBucket } from "./client"
import { STORAGE_S3_INTEGRATION_ID, type StorageS3Values } from "./index"

/** Servidor da integração Storage S3: o cliente (`./client`), o teste de conexão e o adaptador. */
export { storageErrorInfo, getSignedUrlExpiresIn, uploadFile, getFileUrl, getUploadUrl, getFileStream, getFileObject, copyFile, deleteFile, headFile, checkBucket } from "./client"
export type { SignedUrlAudience, StorageErrorInfo, StorageErrorKind, StoredFile } from "./client"

export const testStorage: IntegrationTester = async ({ emit }) => {
    const config = await getIntegrationConfig<StorageS3Values>(STORAGE_S3_INTEGRATION_ID)
    if (!config.endpoint || !config.accessKey || !config.secretKey) fail("Endpoint ou credenciais do Storage não configurados")
    emit("step", `Verificando o bucket "${config.bucket}" em ${config.endpoint}`)
    try {
        await checkBucket()
    } catch (error) {
        fail(`Bucket inacessível: ${describeFetchError(error)}`)
    }
    emit("success", `Bucket "${config.bucket}" acessível`)
    return "Storage S3 acessível"
}

export function storageS3Server(extension: Omit<IntegrationServerAdapter, "id" | "kind"> = {}): IntegrationServerAdapter {
    return defineIntegrationServer({ id: STORAGE_S3_INTEGRATION_ID, tester: testStorage, ...extension })
}
