/**
 * Centralized English (`en`) and French (`fr`) admin interface dictionary and
 * Pacific/Tahiti + XPF formatting helpers.
 *
 * Zero `@/` aliases so Node `--test` imports directly.
 * Public CMS pages are NOT machine-translated here; only approved client
 * translations may be published to public routes.
 */

export type AdminLocale = "en" | "fr";

export interface AdminDictionary {
  nav: {
    dashboard: string;
    properties: string;
    accommodations: string;
    units: string;
    reservations: string;
    calendar: string;
    pages: string;
    media: string;
    amenities: string;
    experiences: string;
    gallery: string;
    reviews: string;
    faqs: string;
    enquiries: string;
    seo: string;
    navigation: string;
    integrations: string;
    users: string;
    settings: string;
    activityLogs: string;
  };
  reservationStatus: {
    confirmed: string;
    modified: string;
    cancelled: string;
    blocked: string;
    deleted: string;
  };
  importStatus: {
    idle: string;
    in_progress: string;
    completed: string;
    partial_failure: string;
  };
  actions: {
    save: string;
    cancel: string;
    publish: string;
    archive: string;
    exportCsv: string;
    syncNow: string;
    retry: string;
    close: string;
  };
  errors: {
    unauthorized: string;
    forbidden: string;
    notConfigured: string;
    syncFailed: string;
    unexpected: string;
  };
}

export const ADMIN_DICTIONARIES: Record<AdminLocale, AdminDictionary> = {
  en: {
    nav: {
      dashboard: "Dashboard",
      properties: "Properties",
      accommodations: "Accommodation",
      units: "Bookable Units",
      reservations: "Reservations",
      calendar: "Reservation Calendar",
      pages: "Website Pages",
      media: "Media Library",
      amenities: "Amenities",
      experiences: "Experiences",
      gallery: "Gallery",
      reviews: "Guest Reviews",
      faqs: "FAQs",
      enquiries: "Enquiries",
      seo: "SEO",
      navigation: "Navigation",
      integrations: "Integrations",
      users: "Users & Permissions",
      settings: "Settings",
      activityLogs: "Activity Logs",
    },
    reservationStatus: {
      confirmed: "Confirmed",
      modified: "Modified",
      cancelled: "Cancelled",
      blocked: "Blocked",
      deleted: "Deleted",
    },
    importStatus: {
      idle: "Idle",
      in_progress: "In Progress",
      completed: "Completed",
      partial_failure: "Partial Failure",
    },
    actions: {
      save: "Save",
      cancel: "Cancel",
      publish: "Publish",
      archive: "Archive",
      exportCsv: "Export CSV",
      syncNow: "Sync Now",
      retry: "Retry",
      close: "Close",
    },
    errors: {
      unauthorized: "Authentication is required.",
      forbidden: "You do not have permission to perform this action.",
      notConfigured: "Smoobu API credentials are not configured on the server.",
      syncFailed: "Reservation synchronization failed. Review sync logs for details.",
      unexpected: "An unexpected error occurred.",
    },
  },
  fr: {
    nav: {
      dashboard: "Tableau de bord",
      properties: "Propriétés",
      accommodations: "Hébergements",
      units: "Unités réservables",
      reservations: "Réservations",
      calendar: "Calendrier",
      pages: "Pages du site",
      media: "Médiathèque",
      amenities: "Équipements",
      experiences: "Expériences",
      gallery: "Galerie",
      reviews: "Avis clients",
      faqs: "FAQ",
      enquiries: "Demandes",
      seo: "Référencement",
      navigation: "Navigation",
      integrations: "Intégrations",
      users: "Utilisateurs et droits",
      settings: "Paramètres",
      activityLogs: "Journal d'activité",
    },
    reservationStatus: {
      confirmed: "Confirmée",
      modified: "Modifiée",
      cancelled: "Annulée",
      blocked: "Bloquée",
      deleted: "Supprimée",
    },
    importStatus: {
      idle: "Inactif",
      in_progress: "En cours",
      completed: "Terminé",
      partial_failure: "Échec partiel",
    },
    actions: {
      save: "Enregistrer",
      cancel: "Annuler",
      publish: "Publier",
      archive: "Archiver",
      exportCsv: "Exporter CSV",
      syncNow: "Synchroniser",
      retry: "Réessayer",
      close: "Fermer",
    },
    errors: {
      unauthorized: "Authentification requise.",
      forbidden: "Vous n'avez pas l'autorisation d'effectuer cette action.",
      notConfigured: "Les identifiants API Smoobu ne sont pas configurés sur le serveur.",
      syncFailed: "La synchronisation des réservations a échoué. Consultez les journaux.",
      unexpected: "Une erreur inattendue est survenue.",
    },
  },
};

export function getAdminDictionary(locale: AdminLocale = "en"): AdminDictionary {
  return ADMIN_DICTIONARIES[locale] ?? ADMIN_DICTIONARIES.en;
}

/**
 * Formats French Polynesian Franc (XPF) amounts with zero decimal places.
 */
export function formatXpfCurrency(
  amount: number | null | undefined,
  locale: AdminLocale = "fr"
): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return "—";
  }
  const rounded = Math.round(amount);
  const tag = locale === "fr" ? "fr-PF" : "en-US";
  try {
    return new Intl.NumberFormat(tag, {
      style: "currency",
      currency: "XPF",
      maximumFractionDigits: 0,
    }).format(rounded);
  } catch {
    return `${rounded.toLocaleString("en-US")} XPF`;
  }
}

export function formatLocalizedDate(
  iso: string | null | undefined,
  locale: AdminLocale = "en",
  timezone = "Pacific/Tahiti"
): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const tag = locale === "fr" ? "fr-PF" : "en-GB";
  try {
    return date.toLocaleDateString(tag, {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: timezone,
    });
  } catch {
    return date.toISOString().slice(0, 10);
  }
}
