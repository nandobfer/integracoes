"use client"

import { AnimatePresence, motion } from "framer-motion"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../ui/card"
import { isPublicFieldVisible, type PublicFieldDef, type PublicFieldValue } from "../../../index"
import type { IntegrationDetailDto } from "../../../core/dto"
import { PublicField } from "../PublicField"
import { TokenField } from "../TokenField"
import { cardMotion, FIELD_GRID, type PublicDraft } from "./draft"

interface PublicFieldsCardProps {
    fields: readonly PublicFieldDef[]
    data: IntegrationDetailDto
    publicValues: PublicDraft
    setPublic: (key: string, value: PublicFieldValue | "") => void
    readOnly?: boolean
    /** Título do card (padrão "Campos públicos"). */
    title?: string
    /** Descrição do card (padrão: o aviso de texto simples). */
    description?: string
    /** Atributos extras do card (ex.: o destaque dos guias do app). */
    target?: Record<string, string | undefined>
    /** Atraso da entrada (cards empilhados). */
    delay?: number
}

/** Descrição padrão do card "Campos públicos" (o skeleton das abas hospedadas reserva o mesmo texto). */
export const PUBLIC_FIELDS_DESCRIPTION = "Salvos em texto simples; visíveis para quem acessa esta integração."

/** Entrada/saída dos campos condicionais (ex.: Cluster ↔ URL ao trocar a "Conexão" do Pusher). */
const conditionalFieldMotion = {
    initial: { opacity: 0, y: -6 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -6 },
    transition: { duration: 0.2, ease: "easeOut" },
} as const

/**
 * Card "Campos públicos": campos em texto simples (tokens com campo próprio). Campos com
 * `visibleWhen` só aparecem quando a condição vale no rascunho; o valor escondido é preservado.
 */
export function PublicFieldsCard({ fields, data, publicValues, setPublic, readOnly, title = "Campos públicos", description = PUBLIC_FIELDS_DESCRIPTION, target, delay = 0.05 }: PublicFieldsCardProps) {
    const visibleFields = fields.filter((field) => isPublicFieldVisible(field, fields, publicValues))
    return (
        <motion.div {...cardMotion} transition={{ ...cardMotion.transition, delay }} {...target}>
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">{title}</CardTitle>
                    <CardDescription>{description}</CardDescription>
                </CardHeader>
                <CardContent className={FIELD_GRID}>
                    <AnimatePresence initial={false}>
                    {visibleFields.map((field) => (
                        <motion.div key={field.key} {...conditionalFieldMotion}>
                        {field.kind === "token" ? (
                            <TokenField
                                field={field}
                                value={String(publicValues[field.key] ?? "")}
                                onChange={(value) => setPublic(field.key, value)}
                                disabled={readOnly}
                                hasSavedValue={Boolean(data.publicValues[field.key])}
                            />
                        ) : (
                            <PublicField
                                field={field}
                                value={publicValues[field.key] ?? ""}
                                onChange={(value) => setPublic(field.key, value)}
                                disabled={readOnly}
                            />
                        )}
                        </motion.div>
                    ))}
                    </AnimatePresence>
                </CardContent>
            </Card>
        </motion.div>
    )
}
