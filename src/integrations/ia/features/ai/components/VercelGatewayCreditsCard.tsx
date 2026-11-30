"use client"

import { motion } from "framer-motion"
import { Wallet } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../../../../react/ui/card"
import { Skeleton } from "../../../../../react/ui/skeleton"
import { ErrorState } from "../../../../../react/feedback/ErrorState"
import { apiErrorMessage } from "../../../../../react/runtime"
import { formatUsd } from "../provider-usage"
import { useVercelGatewayCredits } from "../hooks/useAi"

const usd = (value: number | null) => (value === null ? "—" : formatUsd(value))

/**
 * Saldo de créditos e total usado do Vercel AI Gateway (OPE-230), somados entre TODAS as chaves cadastradas. Chaves
 * que não responderam ficam fora da soma e aparecem no aviso.
 */
export function VercelGatewayCreditsCard() {
    const credits = useVercelGatewayCredits()
    return (
        <Card data-slot="vercel-gateway-credits">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <Wallet className="h-4 w-4 text-primary" aria-hidden />
                    Créditos do Vercel AI Gateway
                </CardTitle>
                <CardDescription>Saldo e total já usado da conta, somados entre as chaves cadastradas (lidos do Gateway, sem gastar créditos).</CardDescription>
            </CardHeader>
            <CardContent>
                {credits.isLoading ? (
                    <div className="grid gap-3 sm:grid-cols-2">
                        <Skeleton className="h-16 w-full" />
                        <Skeleton className="h-16 w-full" />
                    </div>
                ) : credits.isError ? (
                    <ErrorState title="Não foi possível ler os créditos" description={apiErrorMessage(credits.error, "Tente novamente.")} onRetry={() => void credits.refetch()} />
                ) : credits.data ? (
                    <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="space-y-3">
                        <div className="grid gap-3 sm:grid-cols-2">
                            <div className="rounded-md border p-3">
                                <p className="text-xs text-muted-foreground">Saldo</p>
                                <p className="text-lg font-semibold tabular-nums">{usd(credits.data.balance)}</p>
                            </div>
                            <div className="rounded-md border p-3">
                                <p className="text-xs text-muted-foreground">Total usado</p>
                                <p className="text-lg font-semibold tabular-nums">{usd(credits.data.totalUsed)}</p>
                            </div>
                        </div>
                        {credits.data.keys.failures.length > 0 && (
                            <p className="text-sm text-warning" role="status">
                                {credits.data.keys.ok} de {credits.data.keys.total} chave(s) responderam; fora da soma: {credits.data.keys.failures.map((failure) => `“${failure.name}” (${failure.message})`).join(", ")}
                            </p>
                        )}
                    </motion.div>
                ) : null}
            </CardContent>
        </Card>
    )
}
