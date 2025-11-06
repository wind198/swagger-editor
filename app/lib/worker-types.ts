// Shared types for worker communication
export interface WorkerMessage {
  id: string;
  spec: unknown;
  specText?: string; // Raw text for parsing
  action: "parseText";
}

export interface WorkerResponse {
  id: string;
  success: boolean;
  data: unknown;
  error: {
    message: string;
    details?: unknown;
    stack?: string;
  } | null;
}
