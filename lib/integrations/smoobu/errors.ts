export type SmoobuErrorCode =
  | "not_configured"
  | "auth_failed"
  | "permission_denied"
  | "rate_limited"
  | "timeout"
  | "network_error"
  | "invalid_response"
  | "upstream_unavailable";

export function redactSecrets(message: string): string {
  return message
    .replace(/(x-api-key|x-signature|authorization|api[_-]?key|secret)\s*[:=]\s*[^\s,;]+/gi, "$1=[REDACTED]")
    .slice(0, 300);
}

export class SmoobuApiError extends Error {
  readonly code: SmoobuErrorCode;
  readonly statusCode: number | null;
  readonly retryable: boolean;
  readonly retryAfterMs: number | undefined;

  constructor(
    code: SmoobuErrorCode,
    message: string,
    options?: { statusCode?: number | null; retryable?: boolean; retryAfterMs?: number }
  ) {
    super(redactSecrets(message));
    this.name = "SmoobuApiError";
    this.code = code;
    this.statusCode = options?.statusCode ?? null;
    this.retryable = options?.retryable ?? false;
    this.retryAfterMs = options?.retryAfterMs;
  }
}

export function mapErrorCodeToConnectionStatus(
  code: SmoobuErrorCode
): "not_configured" | "auth_failed" | "permission_denied" | "temporarily_unavailable" {
  switch (code) {
    case "not_configured":
      return "not_configured";
    case "auth_failed":
      return "auth_failed";
    case "permission_denied":
      return "permission_denied";
    case "rate_limited":
    case "timeout":
    case "network_error":
    case "invalid_response":
    case "upstream_unavailable":
    default:
      return "temporarily_unavailable";
  }
}
