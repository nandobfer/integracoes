import { redirect } from "next/navigation"
import { registry } from "../../../integrations/registry"
import { Central } from "./central"

export default async function Page({ params }: { params: Promise<{ slug?: string[] }> }) {
    const { slug = [] } = await params
    const match = registry.match(slug)
    if (match?.kind === "redirect") redirect(match.to)
    return <Central slug={slug} />
}
