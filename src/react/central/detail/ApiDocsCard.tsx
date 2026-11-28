"use client"

import type { Dispatch, SetStateAction } from "react"
import { motion } from "framer-motion"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../ui/card"
import type { IntegrationDetailDto } from "../../../core/dto"
import { SwaggerDocsField } from "../SwaggerDocsField"
import { cardMotion, type Draft } from "./draft"

interface ApiDocsCardProps {
    data: IntegrationDetailDto
    draft: Draft
    setDraft: Dispatch<SetStateAction<Draft>>
    dirty: boolean
    readOnly?: boolean
    /** Pode abrir o explorador (padrão: sim). */
    canExplore?: boolean
    onExplore: () => void
}

/** Card "Documentação da API": URL do Swagger e entrada para o explorador. */
export function ApiDocsCard({ data, draft, setDraft, dirty, readOnly, canExplore = true, onExplore }: ApiDocsCardProps) {
    return (
        <motion.div {...cardMotion} transition={{ ...cardMotion.transition, delay: 0.03 }}>
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Documentação da API</CardTitle>
                    <CardDescription>
                        {data.explorerAuth
                            ? `O explorador autentica as chamadas no servidor: ${data.explorerAuth}.`
                            : "Sem autenticação automática: o explorador chama a API sem credenciais."}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <SwaggerDocsField
                        value={draft.swaggerUrl}
                        onChange={(swaggerUrl) => setDraft((prev) => ({ ...prev, swaggerUrl }))}
                        savedUrl={data.swaggerUrl}
                        dirty={dirty}
                        canExplore={canExplore}
                        disabled={readOnly}
                        managed={data.swaggerUrlManaged === true}
                        onExplore={onExplore}
                    />
                </CardContent>
            </Card>
        </motion.div>
    )
}
