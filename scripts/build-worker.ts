// Build script to bundle the TypeScript worker with esbuild
import * as esbuild from "esbuild";
import { NodeModulesPolyfillPlugin } from "@esbuild-plugins/node-modules-polyfill";
import { NodeGlobalsPolyfillPlugin } from "@esbuild-plugins/node-globals-polyfill";
import * as path from "path";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(new URL(import.meta.url).pathname);

const workerEntry = path.join(
  __dirname,
  "../app/workers/swagger-parser.worker.ts"
);
const workerOutput = path.join(__dirname, "../public/swagger-parser.worker.js");

esbuild
  .build({
    entryPoints: [workerEntry],
    bundle: true,
    outfile: workerOutput,
    format: "iife",
    platform: "browser",
    target: "es2020",
    sourcemap: true,
    minify: process.env.NODE_ENV === "production",
    plugins: [
      NodeGlobalsPolyfillPlugin({
        process: true, // Polyfill process global
        buffer: true, // Polyfill Buffer global
      }),
      NodeModulesPolyfillPlugin(),
    ],
    define: {
      "process.env.NODE_ENV": JSON.stringify(
        process.env.NODE_ENV || "development"
      ),
      global: "globalThis",
    },
  })
  .then(() => {
    console.log("✓ Worker built successfully");
  })
  .catch((error: unknown) => {
    console.error("✗ Worker build failed:", error);
    process.exit(1);
  });
