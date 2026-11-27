import { MotionGlobalConfig } from "framer-motion"

// Animações nativas desligadas: com o happy-dom, cancelar uma animação no desmonte rejeita uma promise fora do teste.
MotionGlobalConfig.skipAnimations = true
