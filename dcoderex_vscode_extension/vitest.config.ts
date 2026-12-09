import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["src/test/unit/**/*.test.ts"],
    exclude: ["src/test/integration/**/*.test.ts"],
    setupFiles: [],
    alias: {
      vscode: path.resolve(__dirname, "src/test/mocks/vscode.ts"),
    },
  },
});
