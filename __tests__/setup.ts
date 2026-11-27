import { MotionGlobalConfig } from "framer-motion"

// Animações nativas desligadas: com o happy-dom, cancelar uma animação no desmonte rejeita uma promise fora do teste.
MotionGlobalConfig.skipAnimations = true

// Sem `globals: true`, a Testing Library não desmonta sozinha entre os casos.
import { afterEach } from "vitest"
afterEach(async () => {
    if (typeof document === "undefined") return
    const { cleanup } = await import("@testing-library/react")
    cleanup()
})
