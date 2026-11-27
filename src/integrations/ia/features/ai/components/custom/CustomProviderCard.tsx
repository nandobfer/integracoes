"use client"

import { useState } from "react"
import { useRouter } from "next/navigation.js"
import { Loader2, Pencil, Plug, Trash2 } from "lucide-react"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "../../../../../../react/ui/alert-dialog"
import { Button } from "../../../../../../react/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../../../../react/ui/card"
import { Skeleton } from "../../../../../../react/ui/skeleton"
import { useIntegrationsRegistry } from "../../../../../../react/provider"
import type { AiCustomProviderId } from "../../../../ai/providers"
import { useAiCustomProviders, useDeleteAiCustomProvider } from "../../hooks/useAiCustomProviders"
import { CustomProviderDialog } from "./CustomProviderDialog"

/**
 * Cadastro de um provedor customizado na aba Configuração: URL base e modelos manuais, com Editar e
 * Excluir (pede confirmação; o histórico de consumo continua no painel).
 */
export function CustomProviderCard({ providerId }: { providerId: AiCustomProviderId }) {
    const registry = useIntegrationsRegistry()
    const router = useRouter()
    const { data, isLoading } = useAiCustomProviders()
    const provider = data?.find((item) => item.providerId === providerId) ?? null
    const remove = useDeleteAiCustomProvider(provider?.slug ?? "")
    const [editing, setEditing] = useState(false)
    const [confirming, setConfirming] = useState(false)

    if (isLoading) return <Skeleton className="h-32 w-full" data-slot="custom-provider-skeleton" />
    if (!provider) return null

    return (
        <Card data-slot="custom-provider-card">
            <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
                <div className="min-w-0 space-y-1.5">
                    <CardTitle className="flex items-center gap-2 text-base">
                        <Plug className="h-4 w-4 text-primary" aria-hidden />
                        Provedor customizado
                    </CardTitle>
                    <CardDescription className="break-all">OpenAI compatible em {provider.baseUrl}</CardDescription>
                </div>
                <div className="flex shrink-0 gap-2">
                    <Button type="button" size="sm" variant="outline" className="gap-1.5 bg-transparent" onClick={() => setEditing(true)}>
                        <Pencil className="h-4 w-4" aria-hidden />
                        Editar
                    </Button>
                    <Button type="button" size="sm" variant="outline" className="gap-1.5 bg-transparent text-destructive" onClick={() => setConfirming(true)}>
                        <Trash2 className="h-4 w-4" aria-hidden />
                        Excluir
                    </Button>
                </div>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
                {provider.manualModels.length === 0
                    ? "Nenhum modelo cadastrado à mão: a lista vem de /models."
                    : `${provider.manualModels.length} modelo(s) cadastrado(s) à mão: ${provider.manualModels.map((model) => model.label || model.id).join(", ")}`}
            </CardContent>
            <CustomProviderDialog target={provider} open={editing} onOpenChange={setEditing} />
            <AlertDialog open={confirming} onOpenChange={setConfirming}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Excluir “{provider.name}”?</AlertDialogTitle>
                        <AlertDialogDescription>
                            O cadastro, a configuração e as chaves de API deste provedor são apagados. O histórico de consumo continua no painel. Features e agentes que usam este provedor deixam de gerar até você escolher outro.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={remove.isPending}>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                            disabled={remove.isPending}
                            onClick={(event) => {
                                event.preventDefault()
                                void remove.mutateAsync().then(() => {
                                    setConfirming(false)
                                    router.push(registry.path("ai"))
                                }, () => undefined)
                            }}
                        >
                            {remove.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden />}
                            Excluir
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </Card>
    )
}
