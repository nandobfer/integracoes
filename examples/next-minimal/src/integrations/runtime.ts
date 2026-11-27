import mongoose from "mongoose"
import { createIntegrationsServer, createSecretBox } from "@nandobfer/integracoes/server"
import { aiCostServerAdapters, aiServerAdapters } from "@nandobfer/integracoes/ia/server"
import { pusherRealtime, pusherServer } from "@nandobfer/integracoes/pusher/server"
import { smtpServer } from "@nandobfer/integracoes/smtp/server"
import { storageS3Server } from "@nandobfer/integracoes/storage-s3/server"
import { exemploServer } from "./exemplo.server"
import { registry } from "./registry"

export const integrations = createIntegrationsServer({
    registry,
    adapters: [pusherServer(), smtpServer(), storageS3Server(), ...aiServerAdapters(), ...aiCostServerAdapters(), exemploServer],
    connect: async () => {
        if (mongoose.connection.readyState === 0) await mongoose.connect(process.env.MONGODB_URI!)
    },
    secretBox: createSecretBox(),
    audit: async () => undefined,
    logger: console,
    realtime: pusherRealtime,
    // Troque pela sessão do app: aqui todo mundo é o dono.
    authorize: async () => ({ id: "owner" }),
})
