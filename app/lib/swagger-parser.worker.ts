// Web Worker wrapper - creates and manages the worker instance
// The actual worker code is bundled by esbuild from app/workers/swagger-parser.worker.ts

import type { WorkerMessage, WorkerResponse } from "./worker-types";

let worker: Worker | null = null;

// Re-export types for convenience
export type { WorkerMessage, WorkerResponse };

export function createParserWorker(): Worker {
  if (typeof window === "undefined") {
    throw new Error("Worker can only be created in browser environment");
  }

  if (!worker) {
    // The worker is bundled by esbuild and placed in public/swagger-parser.worker.js
    // In Next.js, files in public/ are served at the root path, so /swagger-parser.worker.js
    // will resolve correctly in both development and production
    const workerPath = "/swagger-parser.worker.js";
    worker = new Worker(workerPath, { type: "module" });
  }

  return worker;
}

export function terminateParserWorker() {
  if (worker) {
    worker.terminate();
    worker = null;
  }
}
