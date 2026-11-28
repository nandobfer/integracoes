"use client"

import { motion } from "framer-motion"
import { defineIntegrationClient, type IntegrationClientAdapter, type IntegrationEditorFormProps } from "../../react/adapter"
import { cardMotion } from "../../react/central/detail/draft"
import { useTargetProps } from "../../react/provider"
import { Badge } from "../../react/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../react/ui/card"
import { AUTH_INTEGRATION_ID, effectiveSignInMethods } from "./index"

/**
 * "Provedores de entrada" na Autenticação: como a tela de entrada fica com os interruptores e as credenciais do
 * rascunho. Ao menos um método fica ligado: sem o Google utilizável, e-mail e senha não desligam.
 */
export function AuthMethodsCard({ data, draft }: Pick<IntegrationEditorFormProps, "data" | "draft">) {
    const target = useTargetProps("auth.provedores")
    const value = (key: string) => draft.publicValues[key] ?? data.publicValues[key]
    const clientId = String(value("clientId") ?? "").trim()
    const secret = draft.secrets.clientSecret
    const secretSet = secret?.action === "set" ? Boolean(secret.value.trim()) : secret?.action === "clear" ? false : Boolean(data.secrets.clientSecret?.configured)
    const methods = effectiveSignInMethods({ emailPasswordEnabled: value("emailPasswordEnabled") !== false, googleEnabled: value("googleEnabled") !== false, googleConfigured: Boolean(clientId && secretSet) })
    const googleState = value("googleEnabled") === false ? "Desligado" : methods.google ? "Ativo" : "Não configurado"

    return (
        <motion.div {...cardMotion} {...target}>
            <Card>
                <CardHeader>
                    <CardTitle>Provedores de entrada</CardTitle>
                    <CardDescription>O que a tela de entrada mostra com a configuração abaixo (depois de salvar).</CardDescription>
                </CardHeader>
                <CardContent>
                    <ul className="divide-y">
                        <li className="flex items-center justify-between gap-4 py-3">
                            <span className="font-medium">E-mail e senha</span>
                            <Badge variant={methods.emailPassword ? "success" : "secondary"}>{methods.emailPassword ? "Ativo" : "Desligado"}</Badge>
                        </li>
                        <li className="flex items-center justify-between gap-4 py-3">
                            <span className="font-medium">Google</span>
                            <Badge variant={methods.google ? "success" : googleState === "Desligado" ? "secondary" : "warning"}>{googleState}</Badge>
                        </li>
                    </ul>
                </CardContent>
            </Card>
        </motion.div>
    )
}

/** Adaptador de cliente: o card "Provedores de entrada" no editor padrão. */
export function authClient(): IntegrationClientAdapter {
    return defineIntegrationClient({ id: AUTH_INTEGRATION_ID, cards: ({ data, draft }) => <AuthMethodsCard data={data} draft={draft} /> })
}
