import { defineConfig } from "vitest/config";

// Separate from vite.config.ts, whose root is src/web, so tests everywhere are found.
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts", "pipeline/**/*.test.ts"],
  },
});
