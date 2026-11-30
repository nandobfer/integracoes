"use client"

import { useState } from "react"
import Link from "next/link.js"
import { useRouter } from "next/navigation.js"
import { AlertTriangle, Loader2, Pencil, Plug, Trash2 } from "lucide-react"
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
import { AI_PROVIDERS_HUB_ID } from "../../../../constants"
import { useAiCustomProviderUsages, useAiCustomProviders, useDeleteAiCustomProvider } from "../../hooks/useAiCustomProviders"
import { CustomProviderDialog } from "./CustomProviderDialog"

/**
 * Cadastro de um provedor customizado na aba Configuração: URL base e modelos manuais, com Editar e
 * Excluir. A confirmação lista onde o provedor é usado e permite excluir mesmo assim (decisão D4 da OPE-230): as
 * configurações guardam o valor e mostram "Provedor removido" até serem trocadas. O histórico de consumo continua.
 */
export function CustomProviderCard({ providerId }: { providerId: AiCustomProviderId }) {
    const registry = useIntegrationsRegistry()
    const router = useRouter()
    const { data, isLoading } = useAiCustomProviders()
    const provider = data?.find((item) => item.providerId === providerId) ?? null
    const remove = useDeleteAiCustomProvider(provider?.slug ?? "")
    const [editing, setEditing] = useState(false)
    const [confirming, setConfirming] = useState(false)
    const usages = useAiCustomProviderUsages(provider?.slug ?? "", confirming)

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
                    <div className="space-y-2 text-sm" data-slot="custom-provider-usages">
                        {usages.isLoading ? (
                            <Skeleton className="h-10 w-full" />
                        ) : usages.isError ? (
                            // D4 (OPE-230): sem a lista de usos a exclusão fica bloqueada até a consulta dar certo.
                            <div className="flex flex-wrap items-center gap-2">
                                <p className="text-muted-foreground">Não foi possível conferir onde o provedor é usado. Tente de novo para poder excluir.</p>
                                <Button type="button" variant="outline" size="sm" disabled={usages.isFetching} onClick={() => void usages.refetch()}>
                                    {usages.isFetching && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden />}
                                    Tentar novamente
                                </Button>
                            </div>
                        ) : usages.data && usages.data.length > 0 ? (
                            <>
                                <p className="flex items-center gap-1.5 font-medium text-foreground">
                                    <AlertTriangle className="h-4 w-4 text-warning" aria-hidden />
                                    Em uso em {usages.data.length} lugar(es):
                                </p>
                                <ul className="max-h-48 list-disc space-y-1 overflow-y-auto pl-5 text-muted-foreground">
                                    {usages.data.map((usage, index) => (
                                        <li key={`${usage.label}-${index}`}>
                                            {usage.href ? (
                                                <Link href={usage.href} className="underline-offset-2 hover:text-foreground hover:underline">
                                                    {usage.label}
                                                </Link>
                                            ) : (
                                                usage.label
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            </>
                        ) : (
                            <p className="text-muted-foreground">Nenhuma feature ou agente usa este provedor.</p>
                        )}
                    </div>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={remove.isPending}>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                            disabled={remove.isPending || usages.isLoading || usages.isError || !usages.data}
                            onClick={(event) => {
                                event.preventDefault()
                                void remove.mutateAsync().then(() => {
                                    setConfirming(false)
                                    router.push(registry.path(AI_PROVIDERS_HUB_ID))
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
