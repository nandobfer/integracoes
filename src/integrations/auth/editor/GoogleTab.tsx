"use client"

import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import { Check, Copy } from "lucide-react"
import { toast } from "sonner"
import type { PublicFieldValue } from "../../../index"
import type { IntegrationEditorFormProps } from "../../../react/adapter"
import { cardMotion } from "../../../react/central/detail/draft"
import { PublicFieldsCard } from "../../../react/central/detail/PublicFieldsCard"
import { SecretFieldsCard } from "../../../react/central/detail/SecretFieldsCard"
import { useTargetProps } from "../../../react/provider"
import { Button } from "../../../react/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../react/ui/card"
import { AUTH_GOOGLE_CALLBACK_PATH, AUTH_TAB_FIELDS } from "../index"

/** Endereço de retorno do Google neste app (origem da página aberta). */
function useCallbackUrl(): string {
    const [origin, setOrigin] = useState("")
    useEffect(() => setOrigin(window.location.origin), [])
    return `${origin || "<URL do app>"}${AUTH_GOOGLE_CALLBACK_PATH}`
}

/** "Redirecionamento autorizado": o endereço a cadastrar no console do Google, com copiar. */
function CallbackCard() {
    const url = useCallbackUrl()
    const [copied, setCopied] = useState(false)
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(url)
            setCopied(true)
            toast.success("Endereço copiado")
            setTimeout(() => setCopied(false), 1500)
        } catch {
            toast.error("Não foi possível copiar. Selecione o endereço e copie manualmente.")
        }
    }
    return (
        <motion.div {...cardMotion} transition={{ ...cardMotion.transition, delay: 0.15 }}>
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Redirecionamento autorizado</CardTitle>
                    <CardDescription>Cadastre este endereço em console.cloud.google.com › APIs e serviços › Credenciais › o cliente OAuth › URIs de redirecionamento autorizados.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <code className="min-w-0 flex-1 break-all rounded-md border bg-muted/40 px-3 py-2 text-sm" data-testid="auth-google-callback">
                        {url}
                    </code>
                    <Button type="button" variant="outline" onClick={() => void copy()} aria-label="Copiar o endereço de redirecionamento">
                        {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
                        {copied ? "Copiado" : "Copiar"}
                    </Button>
                </CardContent>
            </Card>
        </motion.div>
    )
}

/** Aba "Google": Client ID, Client secret e o redirecionamento a cadastrar no Google. */
export function GoogleTab({ def, data, draft, setDraft, readOnly, capabilities }: IntegrationEditorFormProps) {
    const target = useTargetProps("auth.google")
    const keys = new Set(AUTH_TAB_FIELDS.google)
    const publicFields = def.publicFields.filter((field) => keys.has(field.key))
    const secretFields = def.secretFields.filter((field) => keys.has(field.key))
    const setPublic = (key: string, value: PublicFieldValue | "") => setDraft((prev) => ({ ...prev, publicValues: { ...prev.publicValues, [key]: value } }))
    return (
        <>
            {publicFields.length > 0 && (
                <PublicFieldsCard
                    fields={publicFields}
                    data={data}
                    publicValues={draft.publicValues}
                    setPublic={setPublic}
                    readOnly={readOnly}
                    title="Credenciais OAuth do Google"
                    description='O cliente OAuth 2.0 do tipo "Aplicativo da Web". Sem Client ID e Client secret, a tela de entrada não mostra o Google.'
                    target={target}
                />
            )}
            {secretFields.length > 0 && <SecretFieldsCard fields={secretFields} data={data} draft={draft} setDraft={setDraft} readOnly={readOnly} canReveal={capabilities.reveal} />}
            <CallbackCard />
        </>
    )
}
