"use client"

import Link from "next/link"
import { motion } from "framer-motion"
import { defineIntegrationClient, type IntegrationClientAdapter } from "../../react/adapter"
import { cardMotion } from "../../react/central/detail/draft"
import { useTargetProps } from "../../react/provider"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../react/ui/card"
import { EXA_INTEGRATION_ID, type ExaUsage } from "./index"

/** "Onde é usado" na integração Exa.ai: quem o app informou que usa o motor, com o atalho para a configuração. */
export function ExaUsageCard({ usages }: { usages: readonly ExaUsage[] }) {
    const target = useTargetProps("exa.onde-usado")
    if (!usages.length) return null
    return (
        <motion.div {...cardMotion} {...target}>
            <Card>
                <CardHeader>
                    <CardTitle>Onde é usado</CardTitle>
                    <CardDescription>O Exa.ai é o motor de busca na web destes recursos.</CardDescription>
                </CardHeader>
                <CardContent>
                    <ul className="divide-y">
                        {usages.map((item) => (
                            <li key={item.label} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                                <div className="min-w-0">
                                    <p className="font-medium">{item.label}</p>
                                    <p className="text-sm text-muted-foreground">{item.description}</p>
                                </div>
                                {item.href && (
                                    <Link href={item.href} className="shrink-0 text-sm font-medium text-primary hover:underline">
                                        Abrir a configuração
                                    </Link>
                                )}
                            </li>
                        ))}
                    </ul>
                </CardContent>
            </Card>
        </motion.div>
    )
}

/** Adaptador de cliente: o card "Onde é usado" no editor padrão, com os usos informados pelo app. */
export function exaClient(options: { usages?: readonly ExaUsage[] } = {}): IntegrationClientAdapter {
    const usages = options.usages ?? []
    return defineIntegrationClient({ id: EXA_INTEGRATION_ID, cards: () => <ExaUsageCard usages={usages} /> })
}
