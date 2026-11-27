import { integrations } from "../../../../integrations/runtime"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const { GET, POST, PUT, PATCH, DELETE } = integrations.nextHandlers("integrations")
