"use client";

import { useCallback, useEffect, useMemo } from "react";
import SpecInput from "./components/SpecInput";
import SwaggerViewer from "./components/SwaggerViewer";
import { useParserWorker } from "./lib/use-parser-worker";
import { debounce } from "lodash-es";

export default function Home() {
  const { parseSpec, result, isParsing, cancel } = useParserWorker();

  // Derive parsed spec from result using useMemo
  const parsedSpec = useMemo(() => {
    if (result?.success && result.data) {
      return result.data;
    }
    return null;
  }, [result]);

  const handleSpecChange = useCallback(
    async (spec: string) => {
      if (!spec.trim()) {
        return;
      }
      await parseSpec(spec);
    },
    [parseSpec]
  );

  // Memoize debounced function to avoid recreating on every render
  const debouncedHandleSpecChange = useMemo(
    () => debounce(handleSpecChange, 500),
    [handleSpecChange]
  );

  // Cleanup debounced function on unmount
  useEffect(() => {
    return () => {
      debouncedHandleSpecChange.cancel();
      cancel();
    };
  }, [debouncedHandleSpecChange, cancel]);

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">
            Ethan Le&apos;s OpenAPI Viewer
          </h1>
          <div className="flex items-center gap-4">
            {isParsing && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                <span>Parsing...</span>
              </div>
            )}
            {result && !result.success && (
              <div className="text-sm text-red-600">
                <span className="font-semibold">Error:</span>{" "}
                {result.error?.message}
              </div>
            )}
            {result && result.success && (
              <div className="text-sm text-green-600">
                <span className="font-semibold">✓ Valid</span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel - Spec Input */}
        <div className="w-1/2 border-r border-gray-200 bg-white p-6 overflow-hidden flex flex-col">
          <SpecInput
            onSpecChange={debouncedHandleSpecChange}
            initialValue=""
            disabled={isParsing}
          />

          {/* Error Details */}
          {result && !result.success && result.error && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <h3 className="font-semibold text-red-800 mb-2">
                Validation Error
              </h3>
              <p className="text-sm text-red-700 mb-2">
                {result.error.message}
              </p>
              {!!result.error.details && (
                <details className="text-xs text-red-600">
                  <summary className="cursor-pointer font-semibold">
                    Details
                  </summary>
                  <pre className="mt-2 p-2 bg-red-100 rounded overflow-auto max-h-40">
                    {JSON.stringify(result.error.details, null, 2)}
                  </pre>
                </details>
              )}
            </div>
          )}
        </div>

        {/* Right Panel - Swagger Viewer */}
        <div className="w-1/2 bg-white overflow-auto">
          {isParsing ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-gray-600">
                  Parsing and validating OpenAPI spec...
                </p>
              </div>
            </div>
          ) : parsedSpec ? (
            <SwaggerViewer spec={parsedSpec} />
          ) : (
            <div className="flex items-center justify-center h-full text-gray-500">
              <div className="text-center">
                <p className="text-lg mb-2">No spec loaded</p>
                <p className="text-sm">
                  Enter or upload an OpenAPI specification to view it here
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
