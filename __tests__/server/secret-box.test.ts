import { randomBytes } from "node:crypto"
import { describe, expect, it } from "vitest"
import { createSecretBox, isEncryptedSecret, SecretBoxDecryptError, SecretBoxKeyError } from "../../src/server/secret-box"

/** Cifrado pelo `encryptSecret` do Opex antes da biblioteca, com a chave de 32 bytes `0x07`. */
const LEGACY_KEY = Buffer.alloc(32, 7).toString("base64")
const LEGACY_VECTOR = { v: 1, iv: "1v0Pz7452Qy0zHHX", tag: "reiPGbNlKqhnghpIMz2oww==", ct: "ebN0WDjt9d6MWDy7syQgJY3HV0E=" } as const

describe("createSecretBox", () => {
    it("decifra um segredo gravado pelo código anterior (mesmo formato e mesma derivação de chave)", () => {
        const box = createSecretBox({ key: () => LEGACY_KEY })
        expect(box.decrypt(LEGACY_VECTOR)).toBe("valor-legado-do-opex")
    })

    it("cifra com IV aleatório e sem texto puro no envelope", () => {
        const key = randomBytes(32).toString("base64")
        const box = createSecretBox({ key: () => key })
        const first = box.encrypt("senha-super-secreta")
        const second = box.encrypt("senha-super-secreta")
        expect(isEncryptedSecret(first)).toBe(true)
        expect(JSON.stringify(first)).not.toContain("senha-super-secreta")
        expect(first.iv).not.toBe(second.iv)
        expect(box.decrypt(first)).toBe("senha-super-secreta")
    })

    it("sem chave, recusa cifrar e decifrar (fail-closed)", () => {
        const box = createSecretBox({ key: () => undefined })
        expect(() => box.encrypt("x")).toThrow(SecretBoxKeyError)
        expect(() => box.decrypt(LEGACY_VECTOR)).toThrow(SecretBoxKeyError)
    })

    it("com outra chave, a decifragem falha com erro próprio", () => {
        const box = createSecretBox({ key: () => randomBytes(32).toString("base64") })
        expect(() => box.decrypt(LEGACY_VECTOR)).toThrow(SecretBoxDecryptError)
    })
})
