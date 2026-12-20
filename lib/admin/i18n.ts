/**
 * Centralized English (`en`) and French (`fr`) admin interface dictionary and
 * Pacific/Tahiti + XPF formatting helpers.
 *
 * Zero `@/` aliases so Node `--test` imports directly.
 * Public CMS pages are NOT machine-translated here; only approved client
 * translations may be published to public routes.
 */

export type AdminLocale = "en" | "fr";

export const ADMIN_LOCALE_COOKIE = "lv_admin_locale";

export function parseAdminLocale(value?: string | null): AdminLocale {
  if (!value) return "en";
  const norm = value.trim().toLowerCase();
  if (norm === "fr" || norm.startsWith("fr-")) return "fr";
  return "en";
}

export interface AdminDictionary {
  shell: {
    hospitalityAdmin: string;
    viewPublicSite: string;
    collapseMenu: string;
    expandSidebar: string;
    signOut: string;
    language: string;
    currency: string;
    openMenu: string;
    closeMenu: string;
    groups: {
      overview: string;
      property: string;
      website: string;
      operations: string;
      system: string;
    };
  };
  roles: {
    super_admin: string;
    property_manager: string;
    content_editor: string;
    operations_viewer: string;
  };
  nav: {
    dashboard: string;
    properties: string;
    rooms: string;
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
    activity_logs: string;
  };
  dashboard: {
    title: string;
    signedInAs: string;
    addProperty: string;
    addAccommodation: string;
    uploadMedia: string;
    viewPublicSite: string;
    stats: {
      properties: string;
      published: string;
      drafts: string;
      accommodations: string;
      bookableUnits: string;
      mediaAssets: string;
    };
    websitePublication: string;
    smoobuIntegration: string;
    reservationsAndOccupancy: string;
    credentialsPresent: string;
    notConfigured: string;
    noSyncedReservations: string;
    reservationOperations: string;
    viewReservations: string;
    openCalendar: string;
    metrics: {
      arrivalsToday: string;
      departuresToday: string;
      currentlyStaying: string;
      upcomingConfirmed: string;
      confirmed: string;
      blockedInventory: string;
      cancelled: string;
      unresolvedMappings: string;
      activeByChannel: string;
      grossByCurrency: string;
    };
    recentProperties: string;
    recentAccommodations: string;
    recentActivity: string;
    viewAll: string;
    livePropertySingular: string;
    livePropertyPlural: string;
    noPublishedProperties: string;
    publishedSyncDesc: string;
    configureSmoobuDesc: string;
    occupancyNeedsUnitsDesc: string;
    derivedFromSmoobuDesc: string;
    noChannelData: string;
    noFinancialData: string;
    noRecentProperties: string;
    noRecentRooms: string;
    noRecentActivity: string;
    permittedEntries: string;
  };
  currency: {
    approxShort: string;
    approxUsdNotice: string;
    originalPrefix: string;
    rateAsOf: string;
    rateUnavailable: string;
    grossValueLabel: string;
  };
  reservations: {
    title: string;
    subtitle: string;
    calendarBtn: string;
    exportCsvBtn: string;
    syncControlsBtn: string;
    sourceOfTruthTitle: string;
    sourceOfTruthDesc: string;
    searchPlaceholder: string;
    aria: {
      search: string;
      channel: string;
      status: string;
      property: string;
      room: string;
      unit: string;
      dateFrom: string;
      dateTo: string;
    };
    allChannels: string;
    allStatuses: string;
    allProperties: string;
    allAccommodations: string;
    allUnits: string;
    emptyTitle: string;
    emptyFilteredTitle: string;
    emptyDescUnconfigured: string;
    emptyDescConfigured: string;
    emptyFilteredDesc: string;
    columns: {
      guestRef: string;
      dates: string;
      propertyUnit: string;
      channel: string;
      status: string;
      grossValue: string;
      action: string;
    };
    view: string;
    readOnlyMirrorFooter: string;
    detail: {
      backToAll: string;
      mirrorBannerTitle: string;
      mirrorBannerDesc: string;
      summary: string;
      stayAttribution: string;
      guestInfo: string;
      internalNotes: string;
      internalNotesDesc: string;
      addNotePlaceholder: string;
      addNoteBtn: string;
      noNotes: string;
      financialSummary: string;
      financialDisclaimer: string;
      grossBookedValue: string;
      prepayment: string;
      commission: string;
      paymentStatus: string;
      syncMetadata: string;
      lastSynced: string;
      externalCreated: string;
      externalModified: string;
    };
  };
  calendar: {
    title: string;
    listView: string;
    today: string;
    month: string;
    week: string;
    showCancelled: string;
    allProperties: string;
    allAccommodations: string;
    allUnits: string;
    allChannels: string;
    allStatuses: string;
    unitHeader: string;
    emptyTitle: string;
    emptyDesc: string;
    mobileEmpty: string;
    openFullDetails: string;
    close: string;
    mirrorNote: string;
    smoobuNotConfiguredShort: string;
    awaitingInitialSyncShort: string;
    aria: {
      property: string;
      room: string;
      unit: string;
      channel: string;
      status: string;
    };
    legend: {
      bookingCom: string;
      directWebsite: string;
      manual: string;
      otherChannel: string;
      blocked: string;
    };
  };
  integrations: {
    title: string;
    subtitle: string;
    refreshAccommodations: string;
    testConnection: string;
    credentialsBannerTitle: string;
    tabs: {
      overview: string;
      mapping: string;
      booking: string;
      sync: string;
      readiness: string;
    };
    health: {
      importProgress: string;
      pendingWebhooks: string;
      failedWebhooks: string;
      lastAttempt: string;
      lastSucceeded: string;
      never: string;
      processed: string;
    };
    sync: {
      controlsTitle: string;
      controlsDesc: string;
      scheduledLabel: string;
      enabled: string;
      paused: string;
      pauseBtn: string;
      resumeBtn: string;
      syncNowBtn: string;
      runBoundedImport: string;
      recentRunsTitle: string;
      noRuns: string;
      webhookQueueTitle: string;
      noWebhooks: string;
    };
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
    shell: {
      hospitalityAdmin: "Hospitality Admin",
      viewPublicSite: "View Public Website",
      collapseMenu: "Collapse menu",
      expandSidebar: "Expand sidebar",
      signOut: "Sign Out",
      language: "Language",
      currency: "Display currency",
      openMenu: "Open navigation menu",
      closeMenu: "Close navigation menu",
      groups: {
        overview: "Overview",
        property: "Property Management",
        website: "Website Management",
        operations: "Hospitality Operations",
        system: "System Administration",
      },
    },
    roles: {
      super_admin: "Super Admin",
      property_manager: "Property Manager",
      content_editor: "Content Editor",
      operations_viewer: "Operations Viewer",
    },
    nav: {
      dashboard: "Dashboard",
      properties: "Properties",
      rooms: "Accommodation",
      units: "Bookable Units",
      reservations: "Reservations",
      calendar: "Reservation Calendar",
      pages: "Website Pages",
      media: "Media Library",
      amenities: "Amenities",
      experiences: "Experiences",
      gallery: "Gallery",
      reviews: "Reviews",
      faqs: "FAQs",
      enquiries: "Enquiries",
      seo: "SEO",
      navigation: "Navigation",
      integrations: "Integrations",
      users: "Users & Permissions",
      settings: "Settings",
      activity_logs: "Activity Logs",
    },
    dashboard: {
      title: "Portfolio Dashboard",
      signedInAs: "Signed in as",
      addProperty: "Add Property",
      addAccommodation: "Add Accommodation",
      uploadMedia: "Upload Media",
      viewPublicSite: "View Public Site",
      stats: {
        properties: "Properties",
        published: "Published",
        drafts: "Drafts",
        accommodations: "Accommodations",
        bookableUnits: "Bookable Units",
        mediaAssets: "Media Assets",
      },
      websitePublication: "Website Publication",
      smoobuIntegration: "Smoobu Integration",
      reservationsAndOccupancy: "Reservations & Occupancy",
      credentialsPresent: "Credentials Present",
      notConfigured: "Not Configured",
      noSyncedReservations: "No Synchronized Reservations",
      reservationOperations: "Reservation Operations",
      viewReservations: "View Reservations",
      openCalendar: "Open Calendar",
      metrics: {
        arrivalsToday: "Today's Arrivals",
        departuresToday: "Today's Departures",
        currentlyStaying: "Currently Staying",
        upcomingConfirmed: "Upcoming Confirmed",
        confirmed: "Confirmed",
        blockedInventory: "Blocked Inventory",
        cancelled: "Cancelled",
        unresolvedMappings: "Unresolved Mappings",
        activeByChannel: "Active Reservations by Channel",
        grossByCurrency: "Gross Booked Value (by Currency)",
      },
      recentProperties: "Recently Updated Properties",
      recentAccommodations: "Recently Updated Accommodations",
      recentActivity: "Recent Administrative Activity",
      viewAll: "View all",
      livePropertySingular: "live property",
      livePropertyPlural: "live properties",
      noPublishedProperties: "No published properties yet",
      publishedSyncDesc:
        "Published updates sync directly to public routes and the dynamic sitemap without redeployment.",
      configureSmoobuDesc:
        "Configure Smoobu API credentials and unit mappings to begin mirroring reservations.",
      occupancyNeedsUnitsDesc:
        "Occupancy requires active mapped bookable units and live Smoobu sync.",
      derivedFromSmoobuDesc:
        "Derived strictly from synchronized Smoobu records. Currencies are never summed across units.",
      noChannelData: "No channel breakdown available yet.",
      noFinancialData: "No financial values synchronized yet.",
      noRecentProperties: "No accessible properties found.",
      noRecentRooms: "No accommodations configured yet.",
      noRecentActivity:
        "No administrative activity has been recorded for your accessible scope yet.",
      permittedEntries: "Permitted entries",
    },
    currency: {
      approxShort: "approx.",
      approxUsdNotice: "Approximate USD display only (stored amounts unchanged)",
      originalPrefix: "Original",
      rateAsOf: "ECB rate as of",
      rateUnavailable: "Exchange rate unavailable — showing original currency amounts.",
      grossValueLabel: "Gross Value",
    },
    reservations: {
      title: "Reservations",
      subtitle:
        "Read-only operational mirror synchronized from Smoobu (Booking.com, Direct Website, and connected channels).",
      calendarBtn: "Calendar",
      exportCsvBtn: "Export CSV",
      syncControlsBtn: "Sync Controls",
      sourceOfTruthTitle: "Operational Source of Truth: Smoobu.",
      sourceOfTruthDesc:
        "Modify, cancel, or adjust availability directly inside Smoobu.",
      searchPlaceholder:
        "Search guest, external ID, reference, property, or unit...",
      aria: {
        search: "Search reservations",
        channel: "Filter by channel",
        status: "Filter by status",
        property: "Filter by property",
        room: "Filter by accommodation category",
        unit: "Filter by bookable unit",
        dateFrom: "Stay overlap from date",
        dateTo: "Stay overlap to date",
      },
      allChannels: "All channels",
      allStatuses: "All statuses",
      allProperties: "All properties",
      allAccommodations: "All accommodations",
      allUnits: "All bookable units",
      emptyTitle: "No synchronized reservations yet",
      emptyFilteredTitle: "No reservations match your filters",
      emptyDescUnconfigured:
        "Configure SMOOBU_API_KEY and SMOOBU_API_SECRET on the server to start mirroring Smoobu reservations.",
      emptyDescConfigured:
        "Connect your Smoobu accommodation mappings and run an initial import on the Integrations page.",
      emptyFilteredDesc:
        "Try clearing one or more filters or broadening the stay date range.",
      columns: {
        guestRef: "Guest / Ref",
        dates: "Dates",
        propertyUnit: "Property / Unit",
        channel: "Channel",
        status: "Status",
        grossValue: "Gross Booked Value",
        action: "Action",
      },
      view: "View",
      readOnlyMirrorFooter: "Read-only mirror from Smoobu",
      detail: {
        backToAll: "All Reservations",
        mirrorBannerTitle: "Read-Only Smoobu Mirror:",
        mirrorBannerDesc:
          "Booking dates, guest details, cancellations, and channel pricing are managed in Smoobu and mirrored here automatically. Internal staff notes below stay strictly local to L'Escale Vanille and are preserved across sync runs.",
        summary: "Reservation Summary",
        stayAttribution: "Stay & Accommodation Attribution",
        guestInfo: "Guest Information",
        internalNotes: "Internal Staff Notes",
        internalNotesDesc:
          "Visible only to authorized staff; never sent back to Smoobu or guests.",
        addNotePlaceholder:
          "Add an operational note (e.g., airport transfer ETA, early check-in request)...",
        addNoteBtn: "Add Internal Note",
        noNotes: "No internal notes recorded yet.",
        financialSummary: "Financial Summary",
        financialDisclaimer:
          "Displayed as reported by Smoobu (not an accounting ledger).",
        grossBookedValue: "Gross Booked Value",
        prepayment: "Prepayment",
        commission: "Channel Commission",
        paymentStatus: "Payment Status",
        syncMetadata: "Synchronization Metadata",
        lastSynced: "Last Synced",
        externalCreated: "External Created",
        externalModified: "External Modified",
      },
    },
    calendar: {
      title: "Reservation Calendar",
      listView: "List View",
      today: "Today",
      month: "Month",
      week: "Week",
      showCancelled: "Show cancelled",
      allProperties: "All properties",
      allAccommodations: "All accommodations",
      allUnits: "All units",
      allChannels: "All channels",
      allStatuses: "All statuses",
      unitHeader: "Unit",
      emptyTitle: "No bookable units configured yet",
      emptyDesc:
        "Create physical bookable units and map them to Smoobu accommodations on the Integrations page to display the reservation timeline.",
      mobileEmpty: "No stays overlap this period.",
      openFullDetails: "Open Full Details",
      close: "Close",
      mirrorNote: "Read-only mirror from Smoobu.",
      smoobuNotConfiguredShort: "Smoobu not configured",
      awaitingInitialSyncShort: "Awaiting initial sync",
      aria: {
        property: "Filter by property",
        room: "Filter by accommodation",
        unit: "Filter by unit",
        channel: "Filter by channel",
        status: "Filter by status",
      },
      legend: {
        bookingCom: "Booking.com",
        directWebsite: "Direct Website",
        manual: "Manual",
        otherChannel: "Other Channel",
        blocked: "Blocked",
      },
    },
    integrations: {
      title: "Smoobu & Direct Booking Integrations",
      subtitle:
        "Manage HMAC-authenticated Smoobu connectivity, accommodation unit mappings, verified booking engine settings, reservation sync, and webhook monitoring.",
      refreshAccommodations: "Refresh Accommodations",
      testConnection: "Test Connection",
      credentialsBannerTitle: "Credentials Required:",
      tabs: {
        overview: "Overview & Health",
        mapping: "Accommodation Mapping",
        booking: "Booking Engine",
        sync: "Sync & Webhooks",
        readiness: "Channels & Readiness",
      },
      health: {
        importProgress: "Import Progress",
        pendingWebhooks: "Pending Webhooks",
        failedWebhooks: "Failed Webhooks",
        lastAttempt: "Last Sync Attempt",
        lastSucceeded: "Last Sync Succeeded",
        never: "Never",
        processed: "processed",
      },
      sync: {
        controlsTitle: "Reservation Synchronization Controls",
        controlsDesc:
          "Smoobu remains the operational source of truth. Manual and scheduled sync runs mirror reservations read-only while preserving internal staff notes.",
        scheduledLabel: "Scheduled Reconciliation (every 30 min via Cloudflare Cron)",
        enabled: "Enabled",
        paused: "Paused",
        pauseBtn: "Pause Scheduled Sync",
        resumeBtn: "Resume Scheduled Sync",
        syncNowBtn: "Sync Now",
        runBoundedImport: "Run Bounded Import",
        recentRunsTitle: "Recent Sync Runs",
        noRuns: "No synchronization runs recorded yet.",
        webhookQueueTitle: "Inbound Webhook Event Queue",
        noWebhooks: "No webhook events received yet.",
      },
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
    shell: {
      hospitalityAdmin: "Administration hôtelière",
      viewPublicSite: "Voir le site public",
      collapseMenu: "Réduire le menu",
      expandSidebar: "Développer le menu",
      signOut: "Déconnexion",
      language: "Langue",
      currency: "Devise d'affichage",
      openMenu: "Ouvrir le menu de navigation",
      closeMenu: "Fermer le menu de navigation",
      groups: {
        overview: "Aperçu",
        property: "Gestion des propriétés",
        website: "Gestion du site web",
        operations: "Opérations",
        system: "Administration système",
      },
    },
    roles: {
      super_admin: "Super administrateur",
      property_manager: "Responsable propriété",
      content_editor: "Éditeur de contenu",
      operations_viewer: "Lecteur opérations",
    },
    nav: {
      dashboard: "Tableau de bord",
      properties: "Propriétés",
      rooms: "Hébergements",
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
      activity_logs: "Journal d'activité",
    },
    dashboard: {
      title: "Tableau de bord du portefeuille",
      signedInAs: "Connecté en tant que",
      addProperty: "Ajouter une propriété",
      addAccommodation: "Ajouter un hébergement",
      uploadMedia: "Importer un média",
      viewPublicSite: "Voir le site public",
      stats: {
        properties: "Propriétés",
        published: "Publiées",
        drafts: "Brouillons",
        accommodations: "Hébergements",
        bookableUnits: "Unités réservables",
        mediaAssets: "Médias",
      },
      websitePublication: "Publication du site",
      smoobuIntegration: "Intégration Smoobu",
      reservationsAndOccupancy: "Réservations et occupation",
      credentialsPresent: "Identifiants présents",
      notConfigured: "Non configurée",
      noSyncedReservations: "Aucune réservation synchronisée",
      reservationOperations: "Opérations réservations",
      viewReservations: "Voir les réservations",
      openCalendar: "Ouvrir le calendrier",
      metrics: {
        arrivalsToday: "Arrivées du jour",
        departuresToday: "Départs du jour",
        currentlyStaying: "Séjours en cours",
        upcomingConfirmed: "À venir confirmées",
        confirmed: "Confirmées",
        blockedInventory: "Dates bloquées",
        cancelled: "Annulées",
        unresolvedMappings: "Correspondances manquantes",
        activeByChannel: "Réservations actives par canal",
        grossByCurrency: "Valeur brute réservée (par devise)",
      },
      recentProperties: "Propriétés récemment modifiées",
      recentAccommodations: "Hébergements récemment modifiés",
      recentActivity: "Activité administrative récente",
      viewAll: "Tout voir",
      livePropertySingular: "propriété en ligne",
      livePropertyPlural: "propriétés en ligne",
      noPublishedProperties: "Aucune propriété publiée",
      publishedSyncDesc:
        "Les modifications publiées apparaissent directement sur le site public et le plan du site sans redéploiement.",
      configureSmoobuDesc:
        "Configurez les identifiants API Smoobu et les correspondances d'unités pour synchroniser les réservations.",
      occupancyNeedsUnitsDesc:
        "Le taux d'occupation nécessite des unités réservables actives associées et une synchronisation Smoobu.",
      derivedFromSmoobuDesc:
        "Calculé à partir des enregistrements Smoobu synchronisés. Les devises ne sont jamais additionnées entre elles.",
      noChannelData: "Aucune répartition par canal disponible.",
      noFinancialData: "Aucune donnée financière synchronisée.",
      noRecentProperties: "Aucune propriété accessible trouvée.",
      noRecentRooms: "Aucun hébergement configuré.",
      noRecentActivity:
        "Aucune activité administrative enregistrée dans votre périmètre.",
      permittedEntries: "Entrées autorisées",
    },
    currency: {
      approxShort: "env.",
      approxUsdNotice: "Affichage USD approximatif uniquement (montants enregistrés inchangés)",
      originalPrefix: "Original",
      rateAsOf: "Taux BCE au",
      rateUnavailable: "Taux de change indisponible — montants d'origine affichés.",
      grossValueLabel: "Montant brut",
    },
    reservations: {
      title: "Réservations",
      subtitle:
        "Miroir opérationnel en lecture seule synchronisé depuis Smoobu (Booking.com, site direct et canaux connectés).",
      calendarBtn: "Calendrier",
      exportCsvBtn: "Exporter CSV",
      syncControlsBtn: "Synchronisation",
      sourceOfTruthTitle: "Source opérationnelle de vérité : Smoobu.",
      sourceOfTruthDesc:
        "Modifiez, annulez ou ajustez les disponibilités directement dans Smoobu.",
      searchPlaceholder:
        "Rechercher un client, identifiant externe, référence, propriété ou unité...",
      aria: {
        search: "Rechercher des réservations",
        channel: "Filtrer par canal",
        status: "Filtrer par statut",
        property: "Filtrer par propriété",
        room: "Filtrer par catégorie d'hébergement",
        unit: "Filtrer par unité réservable",
        dateFrom: "Date de début du séjour",
        dateTo: "Date de fin du séjour",
      },
      allChannels: "Tous les canaux",
      allStatuses: "Tous les statuts",
      allProperties: "Toutes les propriétés",
      allAccommodations: "Tous les hébergements",
      allUnits: "Toutes les unités",
      emptyTitle: "Aucune réservation synchronisée pour le moment",
      emptyFilteredTitle: "Aucune réservation ne correspond à vos filtres",
      emptyDescUnconfigured:
        "Configurez SMOOBU_API_KEY et SMOOBU_API_SECRET sur le serveur pour démarrer la synchronisation Smoobu.",
      emptyDescConfigured:
        "Associez vos hébergements Smoobu et lancez un import initial depuis la page Intégrations.",
      emptyFilteredDesc:
        "Essayez d'effacer un ou plusieurs filtres ou d'élargir la période.",
      columns: {
        guestRef: "Client / Réf.",
        dates: "Dates",
        propertyUnit: "Propriété / Unité",
        channel: "Canal",
        status: "Statut",
        grossValue: "Valeur brute",
        action: "Action",
      },
      view: "Voir",
      readOnlyMirrorFooter: "Miroir en lecture seule depuis Smoobu",
      detail: {
        backToAll: "Toutes les réservations",
        mirrorBannerTitle: "Miroir Smoobu en lecture seule :",
        mirrorBannerDesc:
          "Les dates, coordonnées client, annulations et tarifs sont gérés dans Smoobu et reflétés ici automatiquement. Les notes internes ci-dessous restent locales et conservées lors des synchronisations.",
        summary: "Résumé de la réservation",
        stayAttribution: "Séjour et attribution",
        guestInfo: "Informations client",
        internalNotes: "Notes internes équipe",
        internalNotesDesc:
          "Visibles uniquement par l'équipe autorisée ; jamais envoyées à Smoobu ou au client.",
        addNotePlaceholder:
          "Ajouter une note opérationnelle (ex. heure transfert aéroport, arrivée anticipée)...",
        addNoteBtn: "Ajouter la note",
        noNotes: "Aucune note interne enregistrée.",
        financialSummary: "Résumé financier",
        financialDisclaimer:
          "Affiché tel que transmis par Smoobu (ne remplace pas un logiciel comptable).",
        grossBookedValue: "Valeur brute réservée",
        prepayment: "Acompte",
        commission: "Commission canal",
        paymentStatus: "Statut de paiement",
        syncMetadata: "Métadonnées de synchronisation",
        lastSynced: "Dernière synchro",
        externalCreated: "Créée (externe)",
        externalModified: "Modifiée (externe)",
      },
    },
    calendar: {
      title: "Calendrier des réservations",
      listView: "Vue liste",
      today: "Aujourd'hui",
      month: "Mois",
      week: "Semaine",
      showCancelled: "Afficher annulées",
      allProperties: "Toutes les propriétés",
      allAccommodations: "Tous les hébergements",
      allUnits: "Toutes les unités",
      allChannels: "Tous les canaux",
      allStatuses: "Tous les statuts",
      unitHeader: "Unité",
      emptyTitle: "Aucune unité réservable configurée",
      emptyDesc:
        "Créez des unités physiques et associez-les aux hébergements Smoobu dans la page Intégrations pour afficher le calendrier.",
      mobileEmpty: "Aucun séjour sur cette période.",
      openFullDetails: "Ouvrir les détails",
      close: "Fermer",
      mirrorNote: "Miroir en lecture seule depuis Smoobu.",
      smoobuNotConfiguredShort: "Smoobu non configuré",
      awaitingInitialSyncShort: "En attente de synchronisation initiale",
      aria: {
        property: "Filtrer par propriété",
        room: "Filtrer par hébergement",
        unit: "Filtrer par unité",
        channel: "Filtrer par canal",
        status: "Filtrer par statut",
      },
      legend: {
        bookingCom: "Booking.com",
        directWebsite: "Site direct",
        manual: "Manuel",
        otherChannel: "Autre canal",
        blocked: "Bloquée",
      },
    },
    integrations: {
      title: "Intégrations Smoobu et réservation directe",
      subtitle:
        "Gérez la connexion HMAC Smoobu, les correspondances d'unités, la configuration du moteur de réservation, la synchronisation et le suivi des webhooks.",
      refreshAccommodations: "Actualiser les hébergements",
      testConnection: "Tester la connexion",
      credentialsBannerTitle: "Identifiants requis :",
      tabs: {
        overview: "Aperçu et santé",
        mapping: "Correspondances",
        booking: "Moteur de réservation",
        sync: "Synchro et webhooks",
        readiness: "Canaux et état",
      },
      health: {
        importProgress: "Progression import",
        pendingWebhooks: "Webhooks en attente",
        failedWebhooks: "Webhooks en échec",
        lastAttempt: "Dernière tentative",
        lastSucceeded: "Dernier succès",
        never: "Jamais",
        processed: "traités",
      },
      sync: {
        controlsTitle: "Contrôles de synchronisation",
        controlsDesc:
          "Smoobu reste la source opérationnelle de vérité. Les synchronisations manuelles et planifiées reflètent les réservations en lecture seule tout en conservant les notes internes.",
        scheduledLabel:
          "Réconciliation planifiée (toutes les 30 min via Cloudflare Cron)",
        enabled: "Activée",
        paused: "En pause",
        pauseBtn: "Mettre en pause",
        resumeBtn: "Reprendre la synchro",
        syncNowBtn: "Synchroniser",
        runBoundedImport: "Lancer l'import borné",
        recentRunsTitle: "Exécutions récentes",
        noRuns: "Aucune synchronisation enregistrée.",
        webhookQueueTitle: "File des webhooks entrants",
        noWebhooks: "Aucun webhook reçu pour le moment.",
      },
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
