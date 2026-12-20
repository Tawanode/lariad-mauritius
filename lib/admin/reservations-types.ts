import type {
  NormalizedReservationStatus,
  SourceClassification,
} from "@/lib/integrations/smoobu/reservation-normalizer";

export interface AdminReservationListItem {
  id: string;
  integrationAccountId: string;
  externalReservationId: string;
  externalReference: string | null;
  externalAccommodationId: string | null;
  propertyId: string | null;
  propertyName: string | null;
  roomCategoryId: string | null;
  roomCategoryName: string | null;
  bookableUnitId: string | null;
  unitCode: string | null;
  unitName: string | null;
  mappingStatus: "mapped" | "unmapped" | "mismatch";
  channelName: string | null;
  sourceClassification: SourceClassification;
  status: NormalizedReservationStatus;
  arrivalDate: string;
  departureDate: string;
  nights: number;
  adults: number | null;
  children: number | null;
  guestName: string | null;
  totalPrice: number | null;
  currency: string | null;
  paymentStatus: string | null;
  syncedAt: string;
}

export interface AdminReservationNote {
  id: string;
  authorId: string | null;
  authorEmail: string | null;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminReservationDetail extends AdminReservationListItem {
  arrivalTime: string | null;
  departureTime: string | null;
  guestEmail: string | null;
  guestPhone: string | null;
  guestLanguage: string | null;
  specialRequests: string | null;
  commissionIncluded: number | null;
  prepaymentAmount: number | null;
  externalCreatedAt: string | null;
  externalUpdatedAt: string | null;
  isDeletedExternally: boolean;
  notes: AdminReservationNote[];
}

export interface AdminSyncRunItem {
  id: string;
  triggerType: string;
  status: string;
  recordsFetched: number;
  recordsCreated: number;
  recordsUpdated: number;
  recordsCancelled: number;
  unmappedCount: number;
  dateFrom: string | null;
  dateTo: string | null;
  durationMs: number | null;
  errorMessage: string | null;
  startedAt: string;
  finishedAt: string | null;
}

export interface AdminWebhookEventItem {
  id: string;
  action: string | null;
  externalResourceId: string | null;
  verificationStatus: string;
  processingStatus: string;
  retryCount: number;
  errorMessage: string | null;
  receivedAt: string;
  processedAt: string | null;
}

export interface AdminSyncMonitoringData {
  syncEnabled: boolean;
  importStatus: "idle" | "in_progress" | "completed" | "partial_failure";
  importNextPage: number;
  importTotalPages: number | null;
  importProcessedCount: number;
  importDateFrom: string | null;
  importDateTo: string | null;
  lastSyncAttemptedAt: string | null;
  lastSyncSucceededAt: string | null;
  lastSyncFailedAt: string | null;
  pendingWebhookCount: number;
  failedWebhookCount: number;
  runs: AdminSyncRunItem[];
  webhookEvents: AdminWebhookEventItem[];
}

export interface AdminReservationMetrics {
  todayTahiti: string;
  totalActiveCount: number;
  arrivalsToday: number;
  departuresToday: number;
  currentlyStaying: number;
  upcomingConfirmed: number;
  confirmedCount: number;
  blockedCount: number;
  cancelledCount: number;
  unresolvedMappings: number;
  byChannel: Record<string, number>;
  grossBookedByCurrency: Record<string, number>;
  occupancyPctToday: number | null;
  mappedActiveUnitCount: number;
  lastSyncAt: string | null;
  lastSyncStatus: string | null;
  connectionStatus: string | null;
  syncEnabled: boolean;
}
