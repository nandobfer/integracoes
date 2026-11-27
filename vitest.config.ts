import { defineConfig } from "vitest/config"

export default defineConfig({
    test: {
        include: ["__tests__/**/*.test.{ts,tsx}"],
        environment: "node",
        maxWorkers: "100%",
        setupFiles: ["__tests__/setup.ts"],
    },
})
