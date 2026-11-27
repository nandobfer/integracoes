import { defineIntegrationServer } from "../../server/adapter.js";
import { describeFetchError, fail } from "../../server/tester.js";
import { getIntegrationConfig } from "../../server/config.js";
import { checkBucket } from "./client.js";
import { STORAGE_S3_INTEGRATION_ID } from "./index.js";
/** Servidor da integração Storage S3: o cliente (`./client`), o teste de conexão e o adaptador. */
export { storageErrorInfo, getSignedUrlExpiresIn, uploadFile, getFileUrl, getUploadUrl, getFileStream, getFileObject, copyFile, deleteFile, headFile, checkBucket } from "./client.js";
export const testStorage = async ({ emit }) => {
    const config = await getIntegrationConfig(STORAGE_S3_INTEGRATION_ID);
    if (!config.endpoint || !config.accessKey || !config.secretKey)
        fail("Endpoint ou credenciais do Storage não configurados");
    emit("step", `Verificando o bucket "${config.bucket}" em ${config.endpoint}`);
    try {
        await checkBucket();
    }
    catch (error) {
        fail(`Bucket inacessível: ${describeFetchError(error)}`);
    }
    emit("success", `Bucket "${config.bucket}" acessível`);
    return "Storage S3 acessível";
};
export function storageS3Server(extension = {}) {
    return defineIntegrationServer({ id: STORAGE_S3_INTEGRATION_ID, tester: testStorage, ...extension });
}
