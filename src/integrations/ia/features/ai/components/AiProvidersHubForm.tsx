"use client"

import { motion } from "framer-motion"
import type { IntegrationEditorFormProps } from "../../../../../react/adapter"
import { DetailHeader } from "../../../../../react/central/detail/DetailHeader"
import { AiProvidersTab } from "./AiProvidersTab"

/**
 * Página "Provedores de IA" (OPE-230): a lista dos provedores fixos e customizados (status, teste, página de cada um)
 * e "Adicionar provedor customizado". Sem campos próprios: cada provedor se configura na própria página.
 */
export function AiProvidersHubForm({ def, data }: IntegrationEditorFormProps) {
    return (
        <motion.div
            key="form"
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="flex min-w-0 flex-col gap-6"
        >
            <DetailHeader def={def} data={data} hasAnySecret={false} />
            <AiProvidersTab />
        </motion.div>
    )
}
