"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  createParserWorker,
  terminateParserWorker,
  WorkerMessage,
  WorkerResponse,
} from "./swagger-parser.worker";
import { promisifyWorkerRequest } from "./worker-utils";

export interface ParseResult {
  success: boolean;
  data: unknown;
  error: {
    message: string;
    details?: unknown;
    stack?: string;
  } | null;
}

export interface UseParserWorkerResult {
  parseSpec: (spec: string) => Promise<void>;
  result: ParseResult | null;
  isParsing: boolean;
  cancel: () => void;
}

/**
 * Hook that uses web workers to keep UI responsive
 * while parsing large OpenAPI specs
 */
export function useParserWorker(): UseParserWorkerResult {
  const [result, setResult] = useState<ParseResult | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const workerRef = useRef<Worker | null>(null);
  const currentRequestIdRef = useRef<string | null>(null);
  const messageHandlersRef = useRef<
    Map<string, (response: WorkerResponse) => void>
  >(new Map());

  useEffect(() => {
    // Create worker on mount
    try {
      workerRef.current = createParserWorker();

      workerRef.current.onmessage = (e: MessageEvent<WorkerResponse>) => {
        const response = e.data;
        const handler = messageHandlersRef.current.get(response.id);
        if (handler) {
          // Handler will clean itself up via the helper
          handler(response);
        }
      };

      workerRef.current.onerror = (error) => {
        console.error("Worker error:", error);
        setResult({
          success: false,
          data: null,
          error: {
            message: "Worker error occurred",
            details: null,
            stack: error.message,
          },
        });
        setIsParsing(false);
      };
    } catch (error: unknown) {
      console.error("Failed to create worker:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Failed to initialize worker";
      const errorStack = error instanceof Error ? error.stack : undefined;
      setResult({
        success: false,
        data: null,
        error: {
          message: "Failed to initialize worker",
          details: errorMessage,
          stack: errorStack,
        },
      });
    }

    return () => {
      // Cleanup
      if (workerRef.current) {
        terminateParserWorker();
        workerRef.current = null;
      }
      messageHandlersRef.current.clear();
    };
  }, []);

  const parseSpec = useCallback(async (spec: string) => {
    if (!workerRef.current) {
      console.error("Worker not initialized");
      return;
    }

    // Cancel previous parse if exists
    if (currentRequestIdRef.current) {
      const previousId = currentRequestIdRef.current;
      messageHandlersRef.current.delete(previousId);
    }

    const requestId =
      Date.now().toString() + Math.random().toString(36).substr(2, 9);
    currentRequestIdRef.current = requestId;
    setIsParsing(true);
    setResult(null);

    // Send raw text to worker - it will handle YAML/JSON detection and parsing
    const message: WorkerMessage = {
      id: requestId,
      spec: null,
      specText: spec,
      action: "parseText",
    };

    // Use helper to promisify worker request
    try {
      const response = await promisifyWorkerRequest(
        workerRef.current,
        message,
        messageHandlersRef.current
      );

      // Only update if this is still the current request
      if (currentRequestIdRef.current === requestId) {
        setResult({
          success: response.success,
          data: response.data,
          error: response.error,
        });
        setIsParsing(false);
        currentRequestIdRef.current = null;
      }
    } catch (error: unknown) {
      if (currentRequestIdRef.current === requestId) {
        const errorMessage =
          error instanceof Error ? error.message : "Parse failed";
        const errorStack = error instanceof Error ? error.stack : undefined;
        setResult({
          success: false,
          data: null,
          error: {
            message: errorMessage,
            details: null,
            stack: errorStack,
          },
        });
        setIsParsing(false);
        currentRequestIdRef.current = null;
      }
    }
  }, []);

  const cancel = useCallback(() => {
    if (currentRequestIdRef.current) {
      messageHandlersRef.current.delete(currentRequestIdRef.current);
      currentRequestIdRef.current = null;
      setIsParsing(false);
    }
  }, []);

  return {
    parseSpec,
    result,
    isParsing,
    cancel,
  };
}
