'use client';

import { useEffect, useRef } from 'react';
import SwaggerUI from 'swagger-ui-react';
import 'swagger-ui-react/swagger-ui.css';

interface SwaggerViewerProps {
  spec: any;
  onTryItOut?: (request: any) => Promise<any>;
}

export default function SwaggerViewer({ spec, onTryItOut }: SwaggerViewerProps) {
  const swaggerRef = useRef<any>(null);

  useEffect(() => {
    // SwaggerUI uses Redux internally, so we don't need to set it up manually
    // The component handles all the state management
  }, [spec]);

  if (!spec) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px] text-gray-500">
        <p>No OpenAPI spec loaded. Please upload or paste a spec to view it.</p>
      </div>
    );
  }

  return (
    <div className="swagger-viewer-container h-full">
      <SwaggerUI
        spec={spec}
        deepLinking={true}
        displayOperationId={false}
        defaultModelsExpandDepth={1}
        defaultModelExpandDepth={1}
        docExpansion="list"
        filter={true}
        showExtensions={true}
        showCommonExtensions={true}
        tryItOutEnabled={true}
        requestInterceptor={(request: any) => {
          // Allow custom request interceptor
          if (onTryItOut) {
            return onTryItOut(request);
          }
          return request;
        }}
        responseInterceptor={(response: any) => {
          // Log responses for debugging
          console.log('API Response:', response);
          return response;
        }}
        onComplete={(system: any) => {
          // Store system reference for potential programmatic access
          swaggerRef.current = system;
        }}
      />
    </div>
  );
}

