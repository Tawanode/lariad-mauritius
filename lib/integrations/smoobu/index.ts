import "server-only";

import { getSmoobuCredentials } from "./config";

export {
  SMOOBU_API_BASE_URL,
  SMOOBU_API_ORIGIN,
  APPROVED_SMOOBU_BOOKING_HOSTS,
  DEFAULT_SMOOBU_ACCOUNT_ID,
  getSmoobuCredentials,
  sanitizeSmoobuBookingUrl,
  sanitizeSmoobuEmbedUrl,
  buildSmoobuEmbedEndpointUrl,
  isSmoobuIframeWidgetEndpoint,
  buildSmoobuLocalizedEmbedUrl,
} from "./config";
export { SmoobuApiError, mapErrorCodeToConnectionStatus, redactSecrets } from "./errors";
export {
  SmoobuClient,
  testSmoobuConnection,
  discoverSmoobuAccommodations,
} from "./client";
export type {
  SmoobuConnectionStatus,
  BookingComConnectionStatus,
  SmoobuAccountProfile,
  DiscoveredSmoobuAccommodation,
} from "./types";

export function getSmoobuIntegrationStatus() {
  const creds = getSmoobuCredentials();
  return {
    configured: Boolean(creds),
    webhookSecretConfigured: Boolean(creds?.webhookSecret),
    mode: "connection_and_discovery" as const,
    baseUrl: "https://login.smoobu.com/api",
  };
}
