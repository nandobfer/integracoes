"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { landingDocumentClasses } from "../../document/classes"
import type { LandingDocument, LandingKitModel } from "../../document/definition"
import { landingEditorApi } from "./api"

/** CSS compilado no servidor para um documento: recompila com espera (400 ms) só quando a lista de classes muda. */
export function useLandingCss(doc: LandingDocument | null | undefined, model?: Pick<LandingKitModel, "secoes" | "blocos">): { css: string; invalidClasses: string[]; failed: boolean } {
    const [state, setState] = useState({ css: "", invalidClasses: [] as string[], failed: false })
    const classesKey = useMemo(() => (doc ? landingDocumentClasses(doc, model).all.join(" ") : ""), [doc, model])
    const docRef = useRef(doc)
    docRef.current = doc
    useEffect(() => {
        if (!docRef.current) return
        const controller = new AbortController()
        const timer = setTimeout(() => {
            landingEditorApi
                .css(docRef.current!, controller.signal)
                .then((result) => setState({ css: result.css, invalidClasses: result.classesInvalidas, failed: false }))
                .catch(() => {
                    if (!controller.signal.aborted) setState((previous) => ({ ...previous, failed: true }))
                })
        }, 400)
        return () => {
            clearTimeout(timer)
            controller.abort()
        }
    }, [classesKey])
    return state
}
