"use client"

import axios from "axios"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { IntegrationsCentral, IntegrationsProvider } from "@nandobfer/integracoes/react"
import { aiClientAdapters } from "@nandobfer/integracoes/ia/react"
import { registry } from "../../../integrations/registry"

const api = axios.create({ baseURL: "/api" })
const queryClient = new QueryClient()

export function Central({ slug }: { slug: string[] }) {
    return (
        <QueryClientProvider client={queryClient}>
            <IntegrationsProvider registry={registry} clients={aiClientAdapters()} api={api}>
                <IntegrationsCentral slug={slug} />
            </IntegrationsProvider>
        </QueryClientProvider>
    )
}
