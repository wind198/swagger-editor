// Web Worker for parsing OpenAPI specs
// This worker runs in a separate thread to keep the UI responsive

import SwaggerParser from "swagger-parser";
import * as yaml from "js-yaml";
import type { WorkerMessage, WorkerResponse } from "../lib/worker-types";

// Type assertion for swagger-parser methods
const parser = SwaggerParser as unknown as {
  dereference: (spec: unknown) => Promise<unknown>;
  validate: (spec: unknown) => Promise<unknown>;
};

/**
 * Detect if text is YAML or JSON and parse accordingly
 */
function parseText(text: string): unknown {
  const trimmed = text.trim();

  // Try to detect JSON first (starts with { or [)
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      return JSON.parse(text);
    } catch {
      // If JSON parsing fails, try YAML
    }
  }

  // Try YAML parsing
  try {
    return yaml.load(text);
  } catch (yamlError) {
    // If YAML fails and it looked like JSON, try JSON again with better error
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      try {
        return JSON.parse(text);
      } catch (jsonError) {
        throw new Error(
          `Failed to parse as JSON: ${
            jsonError instanceof Error ? jsonError.message : "Unknown error"
          }`
        );
      }
    }
    throw new Error(
      `Failed to parse as YAML: ${
        yamlError instanceof Error ? yamlError.message : "Unknown error"
      }`
    );
  }
}

self.onmessage = async function (e: MessageEvent<WorkerMessage>) {
  const { id, specText, action } = e.data;

  try {
    if (action === "parseText") {
      // Parse text (YAML/JSON detection) and then dereference + validate
      if (!specText) {
        throw new Error("No text provided for parsing");
      }

      console.time("benchmark");
      const parsedSpec = parseText(specText);
      console.timeLog("benchmark", "parseText done");

      // Dereference and validate the spec
      const dereferenced = await parser.dereference(parsedSpec);
      console.timeLog("benchmark", "dereference done");
      const validated = await parser.validate(dereferenced);
      console.timeLog("benchmark", "validate done");
      console.timeEnd("benchmark");

      const response: WorkerResponse = {
        id,
        success: true,
        data: validated,
        error: null,
      };

      self.postMessage(response);
    } else {
      // Unknown action
      throw new Error(`Unknown action: ${action}`);
    }
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred";
    const errorStack = error instanceof Error ? error.stack : null;
    const errorDetails =
      error && typeof error === "object" && "details" in error
        ? error.details
        : null;

    const response: WorkerResponse = {
      id,
      success: false,
      data: null,
      error: {
        message: errorMessage,
        details: errorDetails,
        stack: errorStack || undefined,
      },
    };

    self.postMessage(response);
  }
};
