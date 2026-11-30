"use client"

import Link from "next/link.js"
import { AnimatePresence, motion } from "framer-motion"
import { AlertTriangle } from "lucide-react"
import { useQuery } from "@tanstack/react-query"
import type { ApiResponse } from "../../../core/api-types"
import type { PublicFieldValue } from "../../../index"
import type { IntegrationEditorFormProps } from "../../../react/adapter"
import { PublicFieldsCard } from "../../../react/central/detail/PublicFieldsCard"
import { useIntegrationsRegistry, useTargetProps } from "../../../react/provider"
import { integrationsApi, unwrapApi } from "../../../react/runtime"
import { effectiveSignInMethods } from "../index"
import { PASSWORD_RESET_CARDS, PASSWORD_RESET_ROUTE_BASE, PASSWORD_RESET_UNAVAILABLE_REASONS, passwordResetAvailability, type PasswordResetSmtpDto } from "../password-reset-shared"
import { googleConfiguredInDraft } from "./AuthMethodsCard"

export const passwordResetSmtpKey = ["integrations", "auth", "password-reset", "smtp"] as const

/** O SMTP da central tem host? `undefined` enquanto carrega ou quando a rota não responde. */
function useSmtpConfigured(): boolean | undefined {
    const query = useQuery({
        queryKey: passwordResetSmtpKey,
        retry: false,
        queryFn: async () => unwrapApi((await integrationsApi().get<ApiResponse<PasswordResetSmtpDto>>(`/integrations/${PASSWORD_RESET_ROUTE_BASE}/smtp`)).data),
    })
    return query.data?.configured
}

const CARDS = [
    { id: "recuperacao", title: "Recuperação", description: "Liga o fluxo, define por quanto tempo o link vale e o que acontece com as sessões abertas." },
    { id: "limites", title: "Limites", description: "Quantos pedidos de link são aceitos por hora. Acima do limite, a tela responde igual e nenhum e-mail sai." },
    { id: "email", title: "E-mail", description: "Mensagem enviada com o link, pelo remetente da integração SMTP." },
    { id: "textos", title: "Textos das telas", description: "O que as telas de pedido e de nova senha mostram." },
] as const satisfies readonly { id: keyof typeof PASSWORD_RESET_CARDS; title: string; description: string }[]

/** Aviso de recuperação indisponível com a configuração do rascunho (e o caminho para resolver o SMTP). */
function AvailabilityNotice({ reason }: { reason: keyof typeof PASSWORD_RESET_UNAVAILABLE_REASONS | null }) {
    const registry = useIntegrationsRegistry()
    const smtpPath = registry.has("smtp") ? registry.path("smtp") : null
    return (
        <AnimatePresence initial={false}>
            {reason && reason !== "disabled" && (
                <motion.div key={reason} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }} role="status" className="flex gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100" data-testid="password-reset-unavailable">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                    <p>
                        Recuperação indisponível: {PASSWORD_RESET_UNAVAILABLE_REASONS[reason]}{" "}
                        {reason === "smtp-missing" && smtpPath && (
                            <Link href={smtpPath} className="font-medium underline">
                                Abrir a integração SMTP
                            </Link>
                        )}
                    </p>
                </motion.div>
            )}
        </AnimatePresence>
    )
}

/** Aba "Esqueci minha senha": toda a configuração do fluxo de recuperação, em quatro cards. */
export function PasswordResetTab({ def, data, draft, setDraft, readOnly }: IntegrationEditorFormProps) {
    const target = useTargetProps("auth.recuperacao")
    const smtpConfigured = useSmtpConfigured()
    const value = (key: string) => draft.publicValues[key] ?? data.publicValues[key]
    const methods = effectiveSignInMethods({ emailPasswordEnabled: value("emailPasswordEnabled") !== false, googleEnabled: value("googleEnabled") !== false, googleConfigured: googleConfiguredInDraft(data, draft) })
    const availability = passwordResetAvailability({ enabled: value("passwordResetEnabled") !== false, emailPasswordEnabled: methods.emailPassword, smtpConfigured: smtpConfigured !== false })
    const setPublic = (key: string, next: PublicFieldValue | "") => setDraft((prev) => ({ ...prev, publicValues: { ...prev.publicValues, [key]: next } }))
    return (
        <div className="flex min-w-0 flex-col gap-6" {...target}>
            <AvailabilityNotice reason={availability.reason} />
            {CARDS.map((card, index) => {
                const keys = new Set<string>(PASSWORD_RESET_CARDS[card.id])
                const fields = def.publicFields.filter((field) => keys.has(field.key))
                return (
                    <div key={card.id} data-testid={`password-reset-card-${card.id}`}>
                        <PublicFieldsCard fields={fields} data={data} publicValues={draft.publicValues} setPublic={setPublic} readOnly={readOnly} title={card.title} description={card.description} delay={0.05 * index} />
                    </div>
                )
            })}
        </div>
    )
}
