import { defineConfig } from "vitest/config"
import { fileURLToPath } from "node:url"

export default defineConfig({
  // Must mirror `vite.config.ts` exactly. Without it, every spec that touches the
  // inspiration tree fails to resolve `@/lib/registry/raw` — vitest keeps its own
  // resolver and does not inherit the app config.
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src/inspiration", import.meta.url)) },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    css: false,
    testTimeout: 20000,
    coverage: {
      provider: "v8",
      reporter: ["text", "json-summary", "html"],
      reportsDirectory: "./coverage",
      include: ["src/m3.ts", "src/codegen.ts", "src/share.ts", "src/store/persist.ts", "src/lib/**/*.ts"],
      exclude: ["src/lib/**/*.test.ts", "src/lib/**/*.test.tsx", "src/lib/**/index.ts"],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 75,
        statements: 80,
      },
    },
  },
})
