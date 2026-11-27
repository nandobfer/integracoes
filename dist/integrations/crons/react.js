"use client";
import { jsx as _jsx } from "react/jsx-runtime";
import { defineIntegrationClient } from "../../react/adapter.js";
import { CronsEditorForm } from "../../react/central/detail/CronsEditorForm.js";
import { CRONS_ID } from "./index.js";
export { CronsEditorForm };
/** Página da integração Crons em abas (Geral, Rotinas e as abas extras do app). */
export function cronsClient(options = {}) {
    const tabs = options.tabs ?? [];
    const Editor = (props) => _jsx(CronsEditorForm, { ...props, extraTabs: tabs });
    return defineIntegrationClient({ id: CRONS_ID, editor: Editor });
}
