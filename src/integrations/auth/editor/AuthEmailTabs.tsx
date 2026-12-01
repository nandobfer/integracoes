"use client"

import { useMemo, type ReactNode } from "react"
import Link from "next/link.js"
import { AnimatePresence, motion } from "framer-motion"
import { AlertTriangle } from "lucide-react"
import { useQuery } from "@tanstack/react-query"
import type { ApiResponse } from "../../../core/api-types"
import type { PublicFieldValue } from "../../../index"
import type { IntegrationEditorFormProps } from "../../../react/adapter"
import { cardMotion } from "../../../react/central/detail/draft"
import { PublicFieldsCard } from "../../../react/central/detail/PublicFieldsCard"
import { useIntegrationsRegistry, useTargetProps } from "../../../react/provider"
import { integrationsApi, unwrapApi } from "../../../react/runtime"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../react/ui/card"
import { effectiveSignInMethods } from "../index"
import { AUTH_EMAILS_ROUTE_BASE, DEFAULT_EMAIL_BRAND, type AuthEmailsStatusDto, type EmailBrand } from "../email-layout"
import { INVITE_CARDS, INVITE_UNAVAILABLE_REASONS, inviteAvailability, renderInviteEmail, resolveInviteValues, sampleInviteVars } from "../invite-shared"
import { SIGNUP_EMAIL_CARDS, SIGNUP_EMAIL_UNAVAILABLE_REASONS, renderSignupEmail, sampleSignupEmailVars, signupEmailAvailability } from "../signup-email-shared"
import { googleConfiguredInDraft } from "./AuthMethodsCard"

export const authEmailsStatusKey = ["integrations", "auth", "emails", "status"] as const

/**
 * SMTP, marca e o que o app ligou. `undefined` enquanto carrega. A rota só existe quando o app liga um dos e-mails:
 * sem ela (erro), vale "o app não liga".
 */
function useAuthEmailsStatus(): AuthEmailsStatusDto | undefined {
    const query = useQuery({
        queryKey: authEmailsStatusKey,
        retry: false,
        queryFn: async () => unwrapApi((await integrationsApi().get<ApiResponse<AuthEmailsStatusDto>>(`/integrations/${AUTH_EMAILS_ROUTE_BASE}/status`)).data),
    })
    if (query.isError) return { smtpConfigured: true, brand: DEFAULT_EMAIL_BRAND, inviteConfigured: false, signupEmailConfigured: false }
    return query.data
}

/** Aviso visível (o motivo fica na tela, não em dica) com o caminho para resolver o SMTP. */
function Notice({ id, message, smtpLink }: { id: string; message: string | null; smtpLink: boolean }) {
    const registry = useIntegrationsRegistry()
    const smtpPath = registry.has("smtp") ? registry.path("smtp") : null
    return (
        <AnimatePresence initial={false}>
            {message && (
                <motion.div key={message} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }} role="status" className="flex gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100" data-testid={id}>
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                    <p>
                        {message}{" "}
                        {smtpLink && smtpPath && (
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

/** Pré-visualização do e-mail do rascunho, com a marca do Tema, num iframe isolado (sem scripts). */
function EmailPreviewCard({ title, subject, html, delay, testId }: { title: string; subject: string; html: string; delay: number; testId: string }) {
    return (
        <motion.div initial={cardMotion.initial} animate={cardMotion.animate} transition={{ ...cardMotion.transition, delay }} data-testid={testId}>
            <Card>
                <CardHeader>
                    <CardTitle>Pré-visualização</CardTitle>
                    <CardDescription>Como o e-mail chega, com dados de exemplo e a cor e o logo da integração Tema (logo em SVG não aparece nos e-mails: envie PNG no Tema).</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                    <p className="text-sm">
                        <span className="text-muted-foreground">Assunto: </span>
                        <span className="font-medium" data-testid={`${testId}-subject`}>
                            {subject}
                        </span>
                    </p>
                    <iframe title={title} sandbox="" srcDoc={html} className="h-[420px] w-full rounded-md border bg-white" />
                </CardContent>
            </Card>
        </motion.div>
    )
}

function useDraftHelpers({ data, draft, setDraft }: IntegrationEditorFormProps) {
    const values = useMemo(() => ({ ...data.publicValues, ...draft.publicValues }) as Record<string, unknown>, [data.publicValues, draft.publicValues])
    const setPublic = (key: string, next: PublicFieldValue | "") => setDraft((prev) => ({ ...prev, publicValues: { ...prev.publicValues, [key]: next } }))
    return { values, setPublic }
}

function brandOf(status: AuthEmailsStatusDto | undefined): EmailBrand {
    return status?.brand ?? DEFAULT_EMAIL_BRAND
}

function Cards({ props, cards, keysOf, testPrefix }: { props: IntegrationEditorFormProps; cards: readonly { id: string; title: string; description: string }[]; keysOf: (id: string) => readonly string[]; testPrefix: string }): ReactNode {
    const { def, data, draft, readOnly } = props
    const { setPublic } = useDraftHelpers(props)
    return cards.map((card, index) => {
        const keys = new Set<string>(keysOf(card.id))
        const fields = def.publicFields.filter((field) => keys.has(field.key))
        return (
            <div key={card.id} data-testid={`${testPrefix}-card-${card.id}`}>
                <PublicFieldsCard fields={fields} data={data} publicValues={draft.publicValues} setPublic={setPublic} readOnly={readOnly} title={card.title} description={card.description} delay={0.05 * index} />
            </div>
        )
    })
}

const APP_OFF_MESSAGE = "Este app não liga este e-mail: a configuração fica guardada, mas nada é enviado."

const INVITE_CARD_DEFS = [
    { id: "convite", title: "Convite", description: "Liga o convite e define por quanto tempo o link vale. A conta criada sem senha recebe o link para definir a própria senha." },
    { id: "email", title: "E-mail", description: "Mensagem do convite, enviada pelo remetente da integração SMTP, com a cor e o logo da integração Tema." },
    { id: "textos", title: "Textos da tela", description: "O que a tela onde a pessoa define a senha mostra." },
] as const

/** Aba "Convite por e-mail": configuração, e-mail (com pré-visualização) e textos da tela pública. */
export function InviteTab(props: IntegrationEditorFormProps) {
    const target = useTargetProps("auth.convite")
    const status = useAuthEmailsStatus()
    const { values } = useDraftHelpers(props)
    const v = resolveInviteValues(values)
    const methods = effectiveSignInMethods({ emailPasswordEnabled: values.emailPasswordEnabled !== false, googleEnabled: values.googleEnabled !== false, googleConfigured: googleConfiguredInDraft(props.data, props.draft) })
    const availability = inviteAvailability({ enabled: v.inviteEnabled, emailPasswordEnabled: methods.emailPassword, smtpConfigured: status?.smtpConfigured !== false })
    const brand = brandOf(status)
    const preview = renderInviteEmail(values, sampleInviteVars(brand.appName, v.inviteTtlHours), brand)
    const message = status && !status.inviteConfigured ? APP_OFF_MESSAGE : availability.reason && availability.reason !== "disabled" ? `Convite indisponível: ${INVITE_UNAVAILABLE_REASONS[availability.reason]}` : null
    return (
        <div className="flex min-w-0 flex-col gap-6" {...target}>
            <Notice id="invite-unavailable" message={message} smtpLink={availability.reason === "smtp-missing"} />
            <Cards props={props} cards={INVITE_CARD_DEFS} keysOf={(id) => INVITE_CARDS[id as keyof typeof INVITE_CARDS]} testPrefix="invite" />
            <EmailPreviewCard title="Pré-visualização do convite" subject={preview.subject} html={preview.html} delay={0.15} testId="invite-preview" />
        </div>
    )
}

const SIGNUP_CARD_DEFS = [
    { id: "confirmacao", title: "Confirmação", description: "Liga o e-mail que confirma o cadastro de toda conta nova: cadastro pela tela, primeiro login com Google e conta criada pela administração com senha." },
    { id: "email", title: "E-mail", description: "Mensagem de confirmação, enviada pelo remetente da integração SMTP, com a cor e o logo da integração Tema. O link leva à tela de entrada." },
] as const

/** Aba "Confirmação de cadastro": liga o e-mail e configura o texto (com pré-visualização). */
export function SignupEmailTab(props: IntegrationEditorFormProps) {
    const target = useTargetProps("auth.confirmacao")
    const status = useAuthEmailsStatus()
    const { values } = useDraftHelpers(props)
    const availability = signupEmailAvailability({ enabled: values.signupEmailEnabled !== false, smtpConfigured: status?.smtpConfigured !== false })
    const brand = brandOf(status)
    const preview = renderSignupEmail(values, sampleSignupEmailVars(brand.appName), brand)
    const message = status && !status.signupEmailConfigured ? APP_OFF_MESSAGE : availability.reason && availability.reason !== "disabled" ? `Confirmação indisponível: ${SIGNUP_EMAIL_UNAVAILABLE_REASONS[availability.reason]}` : null
    return (
        <div className="flex min-w-0 flex-col gap-6" {...target}>
            <Notice id="signup-email-unavailable" message={message} smtpLink={availability.reason === "smtp-missing"} />
            <Cards props={props} cards={SIGNUP_CARD_DEFS} keysOf={(id) => SIGNUP_EMAIL_CARDS[id as keyof typeof SIGNUP_EMAIL_CARDS]} testPrefix="signup-email" />
            <EmailPreviewCard title="Pré-visualização da confirmação de cadastro" subject={preview.subject} html={preview.html} delay={0.1} testId="signup-email-preview" />
        </div>
    )
}
