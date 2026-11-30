"use client"

import type { Dispatch, SetStateAction } from "react"
import { AnimatePresence, motion } from "framer-motion"
import type { IntegrationDetailDto } from "../../../core/dto"
import { cardMotion, type Draft } from "../../../react/central/detail/draft"
import { useTargetProps } from "../../../react/provider"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../react/ui/card"
import { Switch } from "../../../react/ui/switch"
import { effectiveSignInMethods } from "../index"

const hint = { initial: { opacity: 0, height: 0 }, animate: { opacity: 1, height: "auto" }, exit: { opacity: 0, height: 0 }, transition: { duration: 0.18 } } as const

interface AuthMethodsCardProps {
    data: IntegrationDetailDto
    draft: Draft
    setDraft: Dispatch<SetStateAction<Draft>>
    readOnly?: boolean
    /** Leva à aba Google (dica do Google sem credenciais). */
    onOpenGoogle?: () => void
}

/** Credenciais do Google no rascunho (o segredo pode estar sendo trocado ou limpo). */
export function googleConfiguredInDraft(data: IntegrationDetailDto, draft: Draft): boolean {
    const clientId = String(draft.publicValues.clientId ?? data.publicValues.clientId ?? "").trim()
    const secret = draft.secrets.clientSecret
    const secretSet = secret?.action === "set" ? Boolean(secret.value.trim()) : secret?.action === "clear" ? false : Boolean(data.secrets.clientSecret?.configured)
    return Boolean(clientId && secretSet)
}

/**
 * "Provedores de entrada": um interruptor por provedor, com o que a tela de entrada mostra depois de salvar. Ao menos um
 * método fica ligado: sem o Google utilizável, e-mail e senha fica travado ligado.
 */
export function AuthMethodsCard({ data, draft, setDraft, readOnly, onOpenGoogle }: AuthMethodsCardProps) {
    const target = useTargetProps("auth.provedores")
    const value = (key: string) => draft.publicValues[key] ?? data.publicValues[key]
    const googleConfigured = googleConfiguredInDraft(data, draft)
    const emailOn = value("emailPasswordEnabled") !== false
    const googleOn = value("googleEnabled") !== false
    const methods = effectiveSignInMethods({ emailPasswordEnabled: emailOn, googleEnabled: googleOn, googleConfigured })
    const emailLocked = !methods.google
    const set = (key: string, checked: boolean) => setDraft((prev) => ({ ...prev, publicValues: { ...prev.publicValues, [key]: checked } }))

    return (
        <motion.div {...cardMotion} {...target}>
            <Card>
                <CardHeader>
                    <CardTitle>Provedores de entrada</CardTitle>
                    <CardDescription>O que a tela de entrada mostra com a configuração abaixo (depois de salvar).</CardDescription>
                </CardHeader>
                <CardContent>
                    <ul className="divide-y">
                        <li className="flex flex-col gap-1 py-3">
                            <div className="flex items-center justify-between gap-4">
                                <span className="font-medium" id="auth-provider-email">
                                    E-mail e senha
                                </span>
                                <Switch
                                    aria-labelledby="auth-provider-email"
                                    aria-describedby={emailLocked ? "auth-provider-email-hint" : undefined}
                                    checked={methods.emailPassword}
                                    disabled={readOnly || emailLocked}
                                    onCheckedChange={(checked) => set("emailPasswordEnabled", checked)}
                                />
                            </div>
                            <AnimatePresence initial={false}>
                                {emailLocked && (
                                    <motion.p key="email-locked" {...hint} id="auth-provider-email-hint" className="overflow-hidden text-sm text-muted-foreground">
                                        Fica ligado enquanto o Google não estiver utilizável: ao menos um método de entrada precisa continuar ligado.
                                    </motion.p>
                                )}
                            </AnimatePresence>
                        </li>
                        <li className="flex flex-col gap-1 py-3">
                            <div className="flex items-center justify-between gap-4">
                                <span className="font-medium" id="auth-provider-google">
                                    Google
                                </span>
                                <Switch aria-labelledby="auth-provider-google" aria-describedby={googleOn && !googleConfigured ? "auth-provider-google-hint" : undefined} checked={googleOn} disabled={readOnly} onCheckedChange={(checked) => set("googleEnabled", checked)} />
                            </div>
                            <AnimatePresence initial={false}>
                                {googleOn && !googleConfigured && (
                                    <motion.p key="google-hint" {...hint} id="auth-provider-google-hint" className="overflow-hidden text-sm text-muted-foreground">
                                        Sem Client ID e Client secret, a tela de entrada não mostra o Google.{" "}
                                        {onOpenGoogle && (
                                            <button type="button" className="font-medium text-primary hover:underline focus-visible:underline focus-visible:outline-none" onClick={onOpenGoogle}>
                                                Configure na aba Google
                                            </button>
                                        )}
                                    </motion.p>
                                )}
                            </AnimatePresence>
                        </li>
                    </ul>
                </CardContent>
            </Card>
        </motion.div>
    )
}
