import { createIntegrationRegistry } from "@nandobfer/integracoes"
import { aiCostIntegrations, aiIntegrations, configureIa } from "@nandobfer/integracoes/ia"
import { pusherIntegration } from "@nandobfer/integracoes/pusher"
import { smtpIntegration } from "@nandobfer/integracoes/smtp"
import { storageS3Integration } from "@nandobfer/integracoes/storage-s3"
import { exemploIntegration } from "./exemplo"

configureIa({ appName: "Meu app" })

export const registry = createIntegrationRegistry({
    integrations: [pusherIntegration(), smtpIntegration(), storageS3Integration(), ...aiIntegrations(), ...aiCostIntegrations(), exemploIntegration],
})
