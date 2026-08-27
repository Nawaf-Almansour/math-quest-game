import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/test/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: ["src/math/**/*.ts", "src/game/config/**/*.ts", "src/save/**/*.ts", "src/game/systems/cameraMath.ts"],
    },
  },
});
