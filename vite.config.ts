import { defineConfig } from "vite-plus";
import { lint, fmt, mergeLint } from "@saeris/configs";
import manifest from "./package.json" with { type: "json" };

export default defineConfig({
  lint: mergeLint(lint, {
    overrides: [
      // Import each symbol from the file that defines it, never through an index file that re-exports it.
      {
        files: ["src/**"],
        rules: {
          "no-restricted-imports": [
            "error",
            {
              patterns: [
                {
                  regex: "(^|/)index(\\.js)?$",
                  message:
                    "Import from the file that defines the symbol, not from an index file."
                }
              ]
            }
          ]
        }
      },
      // The entry point and the index files are the re-exports the rule keeps everything else from using.
      {
        files: ["src/index.ts", "src/*/index.ts"],
        rules: { "no-restricted-imports": "off" }
      }
    ]
  }),
  fmt,
  // ── Tasks (Vite Task) ───────────────────────────────────────────────
  run: {
    tasks: {
      build: { command: "vp pack", cache: true },
      dev: { command: "vp pack --watch", cache: false },
      bench: {
        command:
          "vp pack && deoptkit ci bench/validate.bench.mjs bench/convert.bench.mjs",
        cache: false
      }
    }
  },
  // ── Builds (tsdown) ─────────────────────────────────────────────────
  pack: {
    entry: { index: "src/index.ts", valimock: "src/valimock.ts" },
    clean: true,
    format: [`esm`],
    dts: true,
    outDir: `./dist`
  },
  // ── Testing (Vitest) ────────────────────────────────────────────────
  test: {
    name: manifest.name,
    include: ["**/*.{test,spec}.{ts,tsx}"],
    exclude: ["**/node_modules/**", "**/dist/**"],
    environment: "node",
    passWithNoTests: true,
    coverage: {
      include: ["src/**"],
      exclude: ["src/**/__tests__/**"],
      thresholds: { 100: true }
    }
  }
});
