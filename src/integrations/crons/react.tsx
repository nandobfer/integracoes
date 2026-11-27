"use client"

import type { ComponentType } from "react"
import { defineIntegrationClient, type IntegrationClientAdapter, type IntegrationEditorFormProps } from "../../react/adapter"
import { CronsEditorForm, type CronsExtraTab } from "../../react/central/detail/CronsEditorForm"
import { CRONS_ID } from "./index"

export type { CronsExtraTab } from "../../react/central/detail/CronsEditorForm"
export { CronsEditorForm }

/** Página da integração Crons em abas (Geral, Rotinas e as abas extras do app). */
export function cronsClient(options: { tabs?: readonly CronsExtraTab[] } = {}): IntegrationClientAdapter {
    const tabs = options.tabs ?? []
    const Editor: ComponentType<IntegrationEditorFormProps> = (props) => <CronsEditorForm {...props} extraTabs={tabs} />
    return defineIntegrationClient({ id: CRONS_ID, editor: Editor })
}
