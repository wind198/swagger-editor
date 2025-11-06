import type { WorkerMessage, WorkerResponse } from "./worker-types";

/**
 * Promisify a worker request
 * @param worker The worker instance
 * @param message The message to send to the worker
 * @param messageHandlers Map to store message handlers
 * @returns Promise that resolves with the worker response
 */
export function promisifyWorkerRequest(
  worker: Worker,
  message: WorkerMessage,
  messageHandlers: Map<string, (response: WorkerResponse) => void>
): Promise<WorkerResponse> {
  return new Promise<WorkerResponse>((resolve, reject) => {
    // Set up timeout to prevent hanging requests
    const timeout = setTimeout(() => {
      messageHandlers.delete(message.id);
      reject(new Error("Worker request timeout"));
    }, 300000); // 5 minutes timeout

    // Set up handler for this request
    messageHandlers.set(message.id, (response: WorkerResponse) => {
      clearTimeout(timeout);
      messageHandlers.delete(message.id);
      // Always resolve with the response, let caller handle success/error
      resolve(response);
    });

    // Send message to worker
    worker.postMessage(message);
  });
}
