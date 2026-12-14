import { defineConfig } from "vitest/config";

export default defineConfig({
  // `@/…` imports resolve as tsconfig.json's paths say.
  resolve: { tsconfigPaths: true },
  test: {
    include: ["{app,lib,scripts}/**/*.test.{ts,tsx}"],
  },
});
