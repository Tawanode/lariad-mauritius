import type { PublicLocale } from "./config";

export const SITE_DICTIONARY = {
  en: {
    nav: {
      mainAria: "Main Navigation",
      mobileAria: "Mobile Navigation",
      mobileLinksAria: "Mobile Navigation Links",
      openMenu: "Open menu",
      closeMenu: "Close menu",
      home: "Home",
      properties: "Our Properties",
      rooms: "Rooms",
      experiences: "Island Experiences",
      gallery: "Gallery",
      about: "About",
      contact: "Contact",
      bookYourStay: "Book Your Stay",
      backHome: "Back to Homepage",
      languageSwitchAria: "Switch language",
    },
    footer: {
      exploreHeading: "Explore",
      locationHeading: "Location & Contact",
      planStayHeading: "Plan Your Stay",
      copyrightSuffix: "All rights reserved.",
      directions: "Get Directions",
      whatsapp: "WhatsApp",
      footerNavAria: "Footer navigation",
      planStayBody:
        "Check live availability and rates for Vanira Iti and Vanira Nui directly on our website, or contact our team in English or French.",
    },
    cta: {
      bookYourStay: "Book Your Stay",
      checkAvailability: "Check Availability",
      sendEnquiry: "Send Enquiry",
      enquireNow: "Enquire Now",
      enquireAboutApartment: "Enquire About This Apartment",
      enquireAboutStay: "Enquire About Your Stay",
      exploreRooms: "Explore Rooms",
      exploreApartment: "Explore Apartment",
      viewDetails: "View Details",
      roomDetails: "Room Details",
      apartmentDetails: "Apartment Details",
      viewAllRooms: "View All Rooms",
      contactAndEnquiry: "Contact & Enquiry",
      tryAgain: "Try Again",
    },
    booking: {
      eyebrowSuffix: "FRENCH POLYNESIA",
      breadcrumbHome: "Home",
      breadcrumbCurrent: "Reservations",
      title: "Book Your Stay",
      reserveTitle: (name: string) => `Reserve ${name}`,
      subtitleEmbedded: (currency: string, propertyName: string) =>
        `Check live availability, real-time ${currency} pricing, and complete your reservation securely right here at ${propertyName}.`,
      subtitleEnquiry: (propertyName: string) =>
        `Select an apartment at ${propertyName} to enquire directly with our team about dates and availability.`,
      subtitleFallback:
        "Send a direct reservation enquiry to confirm availability and arrival arrangements.",
      allApartments: "All Apartments",
      chooseApartmentAria: "Choose an apartment",
      selected: "Selected",
      guests: (n: number) => `Up to ${n} ${n === 1 ? "guest" : "guests"}`,
      bedroom: (n: number) => `${n} ${n === 1 ? "Bedroom" : "Bedrooms"}`,
      bathroom: (n: number) => `${n} ${n === 1 ? "Bathroom" : "Bathrooms"}`,
      liveAvailabilityRoom: (roomName: string) =>
        `Live availability & instant booking — ${roomName}`,
      liveAvailabilityProperty: (propertyName: string) =>
        `Live availability & instant booking — ${propertyName}`,
      securedBySmoobu: "Secured by Smoobu",
      loadingRates: "Loading live availability and real-time rates…",
      unavailableTitle: "Booking Engine Temporarily Unavailable",
      unavailableDesc:
        "We couldn't load the live booking calendar right now. This can happen if a browser extension or network filter blocks booking widgets.",
      trustNote: (currency: string) =>
        `Live availability, real-time ${currency} rates, taxes, and secure payment are processed directly by Smoobu. No payment details are stored on this website.`,
      needAssistanceTitle: "Need Assistance With Your Stay?",
      directEnquiriesTitle: "Direct Reservation Enquiries",
      needAssistanceDesc: (propertyName: string) =>
        `Have a question about arrival times, airport transfers, or stays at ${propertyName}? Reach our team directly in English or French.`,
      directEnquiriesDesc:
        "Online instant booking for this accommodation is currently unavailable. Send us your preferred dates and our team will reply promptly in English or French.",
      fallbackMetaTitle: "Book Your Stay | L'Escale Vanille, Tahiti",
      fallbackMetaDesc:
        "Check live availability, real-time XPF rates, and reserve Vanira Iti or Vanira Nui directly on L'Escale Vanille through our official embedded Smoobu booking engine.",
      smoobuLangNote: null as string | null,
    },
    room: {
      breadcrumbHome: "Home",
      breadcrumbProperties: "Our Properties",
      breadcrumbRooms: "Rooms",
      apartmentEyebrow: "APARTMENT DETAILS",
      keyDetails: "Key Details",
      maxOccupancy: "Maximum Occupancy",
      sleepingLayout: "Sleeping Layout",
      floorArea: "Floor Area",
      checkInOut: "Check-in / Out",
      upToGuests: (n: number) => `Up to ${n} ${n === 1 ? "guest" : "guests"}`,
      aboutAccommodation: "About This Accommodation",
      roomAmenities: "Room Amenities",
      sharedFacilities: (propertyName: string) =>
        `Shared Property Facilities at ${propertyName}`,
      otherAccommodations: (propertyName: string) =>
        `Other Accommodations at ${propertyName}`,
      viewRoom: "View Room",
      enquiryNotice: (propertyName: string) =>
        `Enquiries are handled directly with ${propertyName}. Sending an enquiry does not confirm a reservation.`,
      openFullscreen: (name: string, index: number, total: number) =>
        `Open fullscreen gallery for ${name} (photo ${index} of ${total})`,
      viewFullSize: (name: string) => `View full-size photo of ${name}`,
      previousPhoto: "Previous photo",
      nextPhoto: "Next photo",
      closeViewer: "Close fullscreen photo viewer",
      thumbnailsAria: (name: string) => `${name} photo thumbnails`,
      viewPhotoOf: (index: number, total: number, alt: string) =>
        `View photo ${index} of ${total}: ${alt}`,
    },
    floatingCta: {
      bookNow: "Book Your Stay",
      callUs: "Call us",
      whatsappUs: "WhatsApp",
    },
    common: {
      breadcrumbAria: "Breadcrumb",
      home: "Home",
      backToTop: "Back to top",
      noPublishedApartments: "No published apartments are listed yet.",
    },
  },
  fr: {
    nav: {
      mainAria: "Navigation principale",
      mobileAria: "Navigation mobile",
      mobileLinksAria: "Liens de navigation mobile",
      openMenu: "Ouvrir le menu",
      closeMenu: "Fermer le menu",
      home: "Accueil",
      properties: "Nos Hébergements",
      rooms: "Appartements",
      experiences: "Expériences",
      gallery: "Galerie",
      about: "À propos",
      contact: "Contact",
      bookYourStay: "Réserver",
      backHome: "Retour à l'accueil",
      languageSwitchAria: "Changer de langue",
    },
    footer: {
      exploreHeading: "Explorer",
      locationHeading: "Adresse & Contact",
      planStayHeading: "Préparer votre séjour",
      copyrightSuffix: "Tous droits réservés.",
      directions: "Itinéraire",
      whatsapp: "WhatsApp",
      footerNavAria: "Navigation de pied de page",
      planStayBody:
        "Consultez les disponibilités et tarifs en temps réel pour Vanira Iti et Vanira Nui directement sur notre site, ou contactez notre équipe en français ou en anglais.",
    },
    cta: {
      bookYourStay: "Réserver votre séjour",
      checkAvailability: "Voir les disponibilités",
      sendEnquiry: "Envoyer une demande",
      enquireNow: "Nous contacter",
      enquireAboutApartment: "Renseignements sur cet appartement",
      enquireAboutStay: "Renseignements sur votre séjour",
      exploreRooms: "Découvrir les appartements",
      exploreApartment: "Voir l'appartement",
      viewDetails: "Voir les détails",
      roomDetails: "Détails de l'appartement",
      apartmentDetails: "Détails de l'appartement",
      viewAllRooms: "Voir tous les appartements",
      contactAndEnquiry: "Contact & Demande",
      tryAgain: "Réessayer",
    },
    booking: {
      eyebrowSuffix: "POLYNÉSIE FRANÇAISE",
      breadcrumbHome: "Accueil",
      breadcrumbCurrent: "Réservations",
      title: "Réserver votre séjour",
      reserveTitle: (name: string) => `Réserver ${name}`,
      subtitleEmbedded: (currency: string, propertyName: string) =>
        `Consultez les disponibilités en temps réel, les tarifs en ${currency} et finalisez votre réservation en toute sécurité directement à ${propertyName}.`,
      subtitleEnquiry: (propertyName: string) =>
        `Sélectionnez un appartement à ${propertyName} pour envoyer une demande directe concernant vos dates et disponibilités.`,
      subtitleFallback:
        "Envoyez une demande de réservation directe pour confirmer les disponibilités et les modalités d'arrivée.",
      allApartments: "Tous les appartements",
      chooseApartmentAria: "Choisir un appartement",
      selected: "Sélectionné",
      guests: (n: number) => `Jusqu'à ${n} ${n === 1 ? "personne" : "personnes"}`,
      bedroom: (n: number) => `${n} ${n === 1 ? "chambre" : "chambres"}`,
      bathroom: (n: number) => `${n} ${n === 1 ? "salle de bain" : "salles de bain"}`,
      liveAvailabilityRoom: (roomName: string) =>
        `Disponibilités en direct et réservation — ${roomName}`,
      liveAvailabilityProperty: (propertyName: string) =>
        `Disponibilités en direct et réservation — ${propertyName}`,
      securedBySmoobu: "Sécurisé par Smoobu",
      loadingRates: "Chargement des disponibilités et tarifs en temps réel…",
      unavailableTitle: "Moteur de réservation temporairement indisponible",
      unavailableDesc:
        "Impossible de charger le calendrier de réservation pour le moment. Une extension de navigateur ou un filtre réseau peut bloquer le module.",
      trustNote: (currency: string) =>
        `Les disponibilités en temps réel, les tarifs en ${currency}, les taxes et le paiement sécurisé sont traités directement par Smoobu. Aucune donnée de paiement n'est enregistrée sur ce site.`,
      needAssistanceTitle: "Besoin d'aide pour votre séjour ?",
      directEnquiriesTitle: "Demandes de réservation directes",
      needAssistanceDesc: (propertyName: string) =>
        `Une question sur les horaires d'arrivée, les transferts depuis l'aéroport ou votre séjour à ${propertyName} ? Contactez notre équipe en français ou en anglais.`,
      directEnquiriesDesc:
        "La réservation instantanée en ligne n'est pas disponible actuellement pour cet hébergement. Envoyez-nous vos dates souhaitées et notre équipe vous répondra rapidement en français ou en anglais.",
      fallbackMetaTitle: "Réserver votre séjour | L'Escale Vanille, Tahiti",
      fallbackMetaDesc:
        "Consultez les disponibilités en direct, les tarifs en XPF et réservez Vanira Iti ou Vanira Nui directement à L'Escale Vanille via notre moteur officiel Smoobu intégré.",
      smoobuLangNote:
        "La langue d'affichage du module de réservation s'adapte automatiquement à la langue configurée dans votre navigateur.",
    },
    room: {
      breadcrumbHome: "Accueil",
      breadcrumbProperties: "Nos Hébergements",
      breadcrumbRooms: "Appartements",
      apartmentEyebrow: "DÉTAILS DE L'APPARTEMENT",
      keyDetails: "Informations clés",
      maxOccupancy: "Capacité maximale",
      sleepingLayout: "Couchages",
      floorArea: "Surface",
      checkInOut: "Arrivée / Départ",
      upToGuests: (n: number) => `Jusqu'à ${n} ${n === 1 ? "personne" : "personnes"}`,
      aboutAccommodation: "À propos de cet appartement",
      roomAmenities: "Équipements de l'appartement",
      sharedFacilities: (propertyName: string) =>
        `Équipements communs à ${propertyName}`,
      otherAccommodations: (propertyName: string) =>
        `Autres appartements à ${propertyName}`,
      viewRoom: "Voir l'appartement",
      enquiryNotice: (propertyName: string) =>
        `Les demandes sont traitées directement avec ${propertyName}. L'envoi d'une demande ne confirme pas la réservation.`,
      openFullscreen: (name: string, index: number, total: number) =>
        `Ouvrir la galerie plein écran pour ${name} (photo ${index} sur ${total})`,
      viewFullSize: (name: string) => `Voir la photo en plein écran de ${name}`,
      previousPhoto: "Photo précédente",
      nextPhoto: "Photo suivante",
      closeViewer: "Fermer la visionneuse plein écran",
      thumbnailsAria: (name: string) => `Miniatures des photos de ${name}`,
      viewPhotoOf: (index: number, total: number, alt: string) =>
        `Voir la photo ${index} sur ${total} : ${alt}`,
    },
    floatingCta: {
      bookNow: "Réserver",
      callUs: "Appeler",
      whatsappUs: "WhatsApp",
    },
    common: {
      breadcrumbAria: "Fil d'Ariane",
      home: "Accueil",
      backToTop: "Haut de page",
      noPublishedApartments: "Aucun appartement publié pour le moment.",
    },
  },
} as const;

export function getDictionary(locale: PublicLocale) {
  return SITE_DICTIONARY[locale];
}

/**
 * Natural French translations for existing English CMS text & database fields
 * when a dedicated published `fr` row has not yet been entered in Supabase Admin.
 * Published French CMS rows ALWAYS take precedence over this fallback map.
 */
const EXACT_FR_MAP: Readonly<Record<string, string>> = {
  // Navigation & Footer
  "Home": "Accueil",
  "Our Properties": "Nos Hébergements",
  "Properties": "Hébergements",
  "Rooms": "Appartements",
  "Rooms & Accommodation": "Appartements & Hébergements",
  "Accommodation": "Hébergement",
  "Island Experiences": "Expériences",
  "Experiences": "Expériences",
  "Gallery": "Galerie",
  "About": "À propos",
  "Contact": "Contact",
  "Contact & Policies": "Contact & Conditions",
  "Contact Us": "Nous contacter",
  "Book Your Stay": "Réserver votre séjour",
  "Book Now": "Réserver",
  "Check Availability": "Voir les disponibilités",
  "Send Enquiry": "Envoyer une demande",
  "Enquire Now": "Nous contacter",
  "Enquire": "Renseignements",
  "Enquire About Your Stay": "Renseignements sur votre séjour",
  "Enquire About This Apartment": "Renseignements sur cet appartement",
  "Enquire About Vanira Iti": "Renseignements sur Vanira Iti",
  "Enquire About Vanira Nui": "Renseignements sur Vanira Nui",
  "Explore Rooms": "Découvrir les appartements",
  "Explore Apartments": "Découvrir les appartements",
  "Explore Apartment": "Voir l'appartement",
  "View Details": "Voir les détails",
  "View All Rooms": "Voir tous les appartements",
  "View All Properties": "Voir tous nos hébergements",
  "View Property": "Voir l'établissement",
  "View Full Gallery": "Voir toute la galerie",
  "Get Directions": "Itinéraire",
  "Open in Google Maps": "Ouvrir dans Google Maps",
  "WhatsApp Reservations": "Réservations WhatsApp",
  "Learn More": "En savoir plus",
  "Read More": "En savoir plus",

  // Eyebrows & Section Headings
  "APARTMENT": "APPARTEMENT",
  "APARTMENT DETAILS": "DÉTAILS DE L'APPARTEMENT",
  "ACCOMMODATION": "HÉBERGEMENT",
  "OUR APARTMENTS": "NOS APPARTEMENTS",
  "OUR ACCOMMODATIONS": "NOS APPARTEMENTS",
  "WELCOME": "BIENVENUE",
  "WELCOME TO TAHITI": "BIENVENUE À TAHITI",
  "IN-ROOM FEATURES": "ÉQUIPEMENTS EN APPARTEMENT",
  "Included Amenities": "Équipements inclus",
  "Shared Property Facilities": "Équipements communs",
  "FACILITIES & COMFORTS": "ÉQUIPEMENTS & CONFORT",
  "Verified Property Amenities": "Équipements de l'établissement",
  "POLICIES & INFORMATION": "CONDITIONS & INFORMATIONS",
  "HOUSE RULES & POLICIES": "RÈGLEMENT & CONDITIONS",
  "House Policies": "Conditions de séjour",
  "Property Policies": "Conditions de l'établissement",
  "Frequently Asked Questions": "Questions fréquentes",
  "FAQ": "FAQ",
  "GUEST REVIEWS": "AVIS VOYAGEURS",
  "What Our Guests Say": "Ce que disent nos voyageurs",
  "PHOTO GALLERY": "GALERIE PHOTOS",
  "ISLAND EXPERIENCES": "EXPÉRIENCES INSULAIRES",
  "EXPLORE TAHITI": "DÉCOUVRIR TAHITI",
  "Nearby Attractions": "Attractions à proximité",
  "Things to Do Nearby": "À découvrir aux alentours",
  "LOCATION": "EMPLACEMENT",
  "FIND US": "NOUS TROUVER",
  "DIRECT RESERVATIONS": "RÉSERVATIONS DIRECTES",
  "STAY WITH US": "SÉJOURNEZ CHEZ NOUS",
  "PLAN YOUR STAY": "PRÉPARER VOTRE SÉJOUR",
  "Find Your Perfect Tahiti Stay": "Trouvez votre séjour idéal à Tahiti",
  "Ready to Experience Tahiti?": "Prêt à découvrir Tahiti ?",
  "Your Tahiti Escape Starts Here": "Votre escale à Tahiti commence ici",

  // Room labels & descriptions
  "Ground Floor Apartment": "Appartement au rez-de-chaussée",
  "Upstairs Apartment": "Appartement à l'étage",
  "Self-Catering Apartment": "Appartement indépendant",
  "Self-Catering Apartments": "Appartements indépendants",
  "2 double beds": "2 lits doubles",
  "1 double bed": "1 lit double",
  "1 Bedroom": "1 chambre",
  "1 Bathroom": "1 salle de bain",
  "4 Guests": "4 personnes",
  "Up to 4 guests": "Jusqu'à 4 personnes",
  "Ground-floor self-catering apartment at L'Escale Vanille sleeping up to 4 guests with 1 bedroom, 1 bathroom, and 2 double beds.":
    "Appartement indépendant au rez-de-chaussée de L'Escale Vanille pouvant accueillir jusqu'à 4 personnes avec 1 chambre, 1 salle de bain et 2 lits doubles.",
  "Upstairs self-catering apartment at L'Escale Vanille sleeping up to 4 guests with 1 bedroom, 1 bathroom, and 2 double beds.":
    "Appartement indépendant à l'étage de L'Escale Vanille pouvant accueillir jusqu'à 4 personnes avec 1 chambre, 1 salle de bain et 2 lits doubles.",
  "Located on the ground floor of L'Escale Vanille in Fa'a'ā, Tahiti, Vanira Iti accommodates up to 4 guests with 1 bedroom, 1 private bathroom, and 2 double beds — just 500 metres from Tahiti-Faa'a International Airport.":
    "Situé au rez-de-chaussée de L'Escale Vanille à Fa'a'ā, Tahiti, Vanira Iti accueille jusqu'à 4 personnes avec 1 chambre, 1 salle de bain privative et 2 lits doubles — à seulement 500 mètres de l'aéroport international de Tahiti-Faa'a.",
  "Located on the upper floor of L'Escale Vanille in Fa'a'ā, Tahiti, Vanira Nui accommodates up to 4 guests with 1 bedroom, 1 private bathroom, and 2 double beds — just 500 metres from Tahiti-Faa'a International Airport.":
    "Situé à l'étage de L'Escale Vanille à Fa'a'ā, Tahiti, Vanira Nui accueille jusqu'à 4 personnes avec 1 chambre, 1 salle de bain privative et 2 lits doubles — à seulement 500 mètres de l'aéroport international de Tahiti-Faa'a.",
  "Choose between Vanira Iti on the ground floor or Vanira Nui upstairs — each sleeping up to 4 guests with 1 bedroom, 1 bathroom, and 2 double beds.":
    "Choisissez entre Vanira Iti au rez-de-chaussée ou Vanira Nui à l'étage — chacun pouvant accueillir jusqu'à 4 personnes avec 1 chambre, 1 salle de bain et 2 lits doubles.",
  "Self-catering holiday apartments in Fa'a'ā, Tahiti — 500 metres from Tahiti-Faa'a International Airport.":
    "Appartements de vacances indépendants à Fa'a'ā, Tahiti — à 500 mètres de l'aéroport international de Tahiti-Faa'a.",
  "English & French": "Français & Anglais",
  "English, French": "Français, Anglais",

  // Common Amenities
  "Free Wi-Fi": "Wi-Fi gratuit",
  "Air Conditioning": "Climatisation",
  "Free Private Parking": "Parking privé gratuit",
  "Free Parking": "Parking gratuit",
  "Private Bathroom": "Salle de bain privative",
  "Equipped Kitchenette": "Kitchenette équipée",
  "Kitchenette": "Kitchenette",
  "Full Kitchen": "Cuisine équipée",
  "Flat-Screen TV": "Télévision écran plat",
  "Garden": "Jardin tropical",
  "Tropical Garden": "Jardin tropical",
  "Terrace": "Terrasse",
  "Covered Terrace": "Terrasse couverte",
  "Airport Proximity": "À 500 m de l'aéroport",
  "Near Airport": "Proche de l'aéroport",
  "Towels & Linens": "Serviettes & linge de maison",
  "Hair Dryer": "Sèche-cheveux",
  "Iron": "Fer à repasser",
  "Refrigerator": "Réfrigérateur",
  "Microwave": "Micro-ondes",
  "Coffee Maker": "Cafetière",
  "Electric Kettle": "Bouilloire électrique",
  "Dining Area": "Coin repas",
  "Outdoor Seating": "Coin détente extérieur",
  "Washing Machine": "Lave-linge",
  "Non-Smoking Rooms": "Chambres non-fumeurs",
  "Family Friendly": "Adapté aux familles",
  "Self Check-In": "Arrivée autonome",
  "Hot Water": "Eau chaude",
  "Wardrobe": "Penderie / Rangement",

  // Policies
  "Check-in": "Arrivée",
  "Check-out": "Départ",
  "Check-in & Check-out": "Arrivée & Départ",
  "Cancellation": "Annulation",
  "Cancellation Policy": "Conditions d'annulation",
  "Smoking": "Tabac",
  "Non-Smoking": "Non-fumeur",
  "Pets": "Animaux",
  "Children": "Enfants",
  "Quiet Hours": "Heures de calme",
  "Damage Deposit": "Caution",
  "Payment": "Paiement",
  "Arrival Information": "Informations d'arrivée",

  // Gallery categories & captions
  "Property": "Établissement",
  "All": "Tout",
  "Exterior": "Extérieur",
  "Interiors": "Intérieurs",
  "Surroundings": "Environs",
  "Apartment — Bedroom": "Appartement — Chambre",
  "Apartment — Sleeping Area": "Appartement — Espace nuit",
  "Property Exterior & Tropical Setting": "Extérieur de la propriété & cadre tropical",
  "Private Apartment Bathroom": "Salle de bain privative de l'appartement",
  "Self-Catering Kitchenette & Dining": "Kitchenette équipée & coin repas",
  "Covered Outdoor Terrace": "Terrasse extérieure couverte",
  "Tropical Garden & Seating": "Jardin tropical & espace détente",
  "Point Venus, Mahina — Tahiti Coast": "Pointe Vénus, Mahina — Côte de Tahiti",
  "Papeete Town Center & Waterfront": "Centre-ville de Papeete & front de mer",
  "Marché de Papeete": "Marché de Papeete",
  "Vaima Shopping Center, Papeete": "Centre Vaima, Papeete",
  "Fautaua Waterfall Valley": "Vallée de la cascade de Fautaua",

  // Key FAQs
  "What is the difference between Vanira Iti and Vanira Nui?":
    "Quelle est la différence entre Vanira Iti et Vanira Nui ?",
  "Vanira Iti is our ground-floor apartment and Vanira Nui is our upstairs apartment. Both accommodate up to 4 guests with 1 bedroom, 1 private bathroom, and 2 double beds.":
    "Vanira Iti est notre appartement au rez-de-chaussée et Vanira Nui se trouve à l'étage. Tous deux accueillent jusqu'à 4 personnes avec 1 chambre, 1 salle de bain privative et 2 lits doubles.",
  "L'Escale Vanille offers two apartments: Vanira Iti (Ground Floor Apartment) and Vanira Nui (Upstairs Apartment). Each accommodates up to 4 guests with 1 bedroom, 1 bathroom, and 2 double beds.":
    "L'Escale Vanille propose deux appartements : Vanira Iti (rez-de-chaussée) et Vanira Nui (étage). Chacun accueille jusqu'à 4 personnes avec 1 chambre, 1 salle de bain et 2 lits doubles.",
  "Yes. Both Vanira Iti and Vanira Nui include their own private bathroom.":
    "Oui. Vanira Iti et Vanira Nui disposent chacun de leur propre salle de bain privative.",
  "Both Vanira Iti (Ground Floor) and Vanira Nui (Upstairs) accommodate up to 4 guests each.":
    "Vanira Iti (rez-de-chaussée) et Vanira Nui (étage) peuvent accueillir jusqu'à 4 personnes chacun.",
  "Both Vanira Iti and Vanira Nui feature 1 bedroom with 2 double beds, accommodating up to 4 guests.":
    "Vanira Iti et Vanira Nui disposent chacun d'une chambre avec 2 lits doubles, pouvant accueillir jusqu'à 4 personnes.",
  "Submit a direct enquiry for Vanira Iti or Vanira Nui via our Contact or Booking page, or message us directly on WhatsApp at +689 89 73 55 76.":
    "Envoyez une demande directe pour Vanira Iti ou Vanira Nui via notre page Contact ou Réservation, ou contactez-nous directement sur WhatsApp au +689 89 73 55 76.",
  "How far is L'Escale Vanille from Tahiti Airport?":
    "À quelle distance se trouve L'Escale Vanille de l'aéroport de Tahiti ?",
  "Does each apartment have a private bathroom?":
    "Chaque appartement dispose-t-il d'une salle de bain privative ?",
  "How many guests can stay in each apartment?":
    "Combien de personnes peuvent séjourner dans chaque appartement ?",
  "What is the bedding configuration?":
    "Quelle est la configuration des lits ?",
  "How do I book or enquire about a stay?":
    "Comment réserver ou envoyer une demande de séjour ?",
  "Is parking available?":
    "Un parking est-il disponible ?",
  "Is Wi-Fi included?":
    "Le Wi-Fi est-il inclus ?",
  "Are the apartments air-conditioned?":
    "Les appartements sont-ils climatisés ?",
  "Do the apartments have a kitchen?":
    "Les appartements disposent-ils d'une cuisine ?",
  "What languages do you speak?":
    "Quelles langues parlez-vous ?",

  // Additional Amenities from Supabase
  "500 m from Airport": "À 500 m de l'aéroport",
  "Self-Catering Kitchenette": "Kitchenette équipée",
  "Free High-Speed Wi-Fi": "Wi-Fi haut débit gratuit",
  "Free On-Site Parking": "Parking gratuit sur place",
  "Bicycle Parking": "Parking à vélos",
  "Tropical Garden & Outdoor Seating": "Jardin tropical et coin détente",
  "Weekly Housekeeping": "Ménage hebdomadaire",
  "Private & Express Check-in / Check-out": "Arrivée / départ privé et express",
  "Airport Shuttle Assistance": "Assistance navette aéroport",
  "Car & Scooter Rental Assistance": "Aide à la location de voiture / scooter",
  "24/7 Exterior & Common Area CCTV": "Vidéosurveillance 24h/24 (extérieurs & parties communes)",
  "Complimentary Toiletries & Towels": "Articles de toilette et serviettes offerts",
  "Private Bathroom with Bath/Shower": "Salle de bain privative avec baignoire/douche",
  "Private Bathroom with Shower": "Salle de bain privative avec douche",
  "2 Double Beds with Fresh Linens": "2 lits doubles avec linge de maison",

  // All 6 Policies (titles + descriptions)
  "Check-in and check-out are flexible upon request and arranged in advance. Please share your expected arrival time when enquiring so we can confirm availability for your schedule.":
    "L'arrivée et le départ sont flexibles sur demande et convenus à l'avance. Merci d'indiquer votre heure d'arrivée estimée afin de confirmer votre accueil.",
  "Smoking Policy": "Politique tabac",
  "All apartments are strictly non-smoking to keep interiors fresh for every guest. Designated outdoor smoking areas are available on the property.":
    "Tous les appartements sont strictement non-fumeurs afin de préserver un intérieur agréable pour chacun. Des zones fumeurs extérieures sont aménagées sur la propriété.",
  "Pet Policy": "Animaux de compagnie",
  "Pets are allowed upon prior request and approval. Additional charges may apply, so please mention your pet before confirming a reservation.":
    "Les animaux de compagnie sont acceptés sur demande préalable. Des frais supplémentaires peuvent s'appliquer ; merci de nous en informer avant confirmation.",
  "House Rules": "Règlement intérieur",
  "No minimum age requirement for check-in. Bachelor/bachelorette parties and loud events are strictly prohibited to preserve the quiet residential neighbourhood.":
    "Aucun âge minimum requis pour l'enregistrement. Les fêtes et événements bruyants sont strictement interdits afin de préserver le calme du quartier résidentiel.",
  "Parking & Arrival Arrangements": "Parking et arrivée",
  "Free private on-site parking and bicycle parking are available for guests. Airport shuttle service and car or scooter rental assistance can be enquired about in advance (subject to confirmation).":
    "Un parking privé gratuit et un parking à vélos sont mis à disposition. Un service de navette aéroport ainsi qu'une aide à la location de voiture ou de scooter peuvent être demandés à l'avance (sous réserve de disponibilité).",
  "Reservations & Languages": "Réservations et langues",
  "Direct enquiries are handled in English and French. For modification requests, cancellation terms, or specific stay conditions, please contact us directly before booking.":
    "Les demandes directes sont traitées en français et en anglais. Pour toute modification, condition d'annulation ou demande spécifique, contactez-nous directement avant de réserver.",

  // Remaining CMS Headings, Eyebrows & Subheadings
  "ABOUT THE PROPERTY": "À PROPOS DE L'ÉTABLISSEMENT",
  "ACCOMMODATION ENQUIRY": "DEMANDE D'HÉBERGEMENT",
  "ACCOMMODATION · FA'A'Ā, TAHITI": "HÉBERGEMENT · FA'A'Ā, TAHITI",
  "ACCOMMODATIONS": "HÉBERGEMENTS",
  "AMENITIES": "ÉQUIPEMENTS",
  "AROUND FA'A'Ā & PAPEETE": "AUTOUR DE FA'A'Ā & PAPEETE",
  "COMFORT & CONVENIENCE": "CONFORT & PRATICITÉ",
  "DIRECT CHANNELS": "CANAUX DIRECTS",
  "DIRECTIONS": "ITINÉRAIRE",
  "DISCOVER TAHITI": "DÉCOUVRIR TAHITI",
  "FACILITIES & CARE": "ÉQUIPEMENTS & SERVICES",
  "FA'A'Ā, TAHITI": "FA'A'Ā, TAHITI",
  "FRENCH POLYNESIA": "POLYNÉSIE FRANÇAISE",
  "GOOD TO KNOW": "BON À SAVOIR",
  "GUEST FEEDBACK": "AVIS VOYAGEURS",
  "WE'RE HERE TO HELP": "NOUS SOMMES À VOTRE ÉCOUTE",
  "WHY GUESTS CHOOSE US": "POURQUOI NOUS CHOISIR",
  "STAY POLICIES": "CONDITIONS DE SÉJOUR",
  "A Glimpse of L'Escale Vanille": "Un aperçu de L'Escale Vanille",
  "A quick look at our walkways, kitchenettes, bathrooms, and tropical garden.":
    "Un aperçu de nos allées, kitchenettes, salles de bain et jardin tropical.",
  "About L'Escale Vanille": "À propos de L'Escale Vanille",
  "Accommodation FAQs": "Questions fréquentes — Hébergements",
  "Accommodations": "Hébergements",
  "Apartments at This Property": "Appartements de cet établissement",
  "At the Gateway to Tahiti": "Aux portes de Tahiti",
  "Beaches & Coastline": "Plages et littoral",
  "Check-in, Rules & Practical Info": "Arrivée, règlement et infos pratiques",
  "Choose Your Apartment": "Choisissez votre appartement",
  "Coastline, Culture & Island Nature": "Littoral, culture et nature insulaire",
  "Comfortable Self-Catering Accommodation": "Hébergement indépendant et confortable",
  "Comfortable independent stays, just 500 metres from Tahiti-Faa'a Airport.":
    "Des séjours indépendants et confortables, à seulement 500 mètres de l'aéroport de Tahiti-Faa'a.",
  "Common questions about our apartments, amenities, and arrival arrangements.":
    "Questions fréquentes sur nos appartements, équipements et modalités d'arrivée.",
  "Contact & Reservations": "Contact & Réservations",
  "Contact Our Property": "Contacter notre établissement",
  "Convenient Airport Location": "Emplacement idéal près de l'aéroport",
  "Convenient Location": "Emplacement pratique",
  "Culture & Local Life": "Culture et vie locale",
  "Discover L'Escale Vanille": "Découvrir L'Escale Vanille",
  "Enquire via WhatsApp": "Contacter via WhatsApp",
  "Essential information to help you plan your arrival and stay in Fa'a'ā, Tahiti.":
    "Informations essentielles pour préparer votre arrivée et votre séjour à Fa'a'ā, Tahiti.",
  "Everything prepared for a restful independent stay.":
    "Tout est prévu pour un séjour indépendant et reposant.",
  "Explore Our Apartments": "Découvrir nos appartements",
  "Explore Our Rooms": "Découvrir nos appartements",
  "Explore Tahiti From Our Doorstep": "Explorez Tahiti depuis notre porte",
  "Explore attractions": "Découvrir les attractions",
  "Facilities & Amenities": "Équipements & services",
  "Find L'Escale Vanille": "Trouver L'Escale Vanille",
  "Find us on the map or open turn-by-turn directions.":
    "Retrouvez-nous sur la carte ou ouvrez l'itinéraire détaillé.",
  "Welcome to L'Escale Vanille": "Bienvenue à L'Escale Vanille",
  "Why Stay at L'Escale Vanille?": "Pourquoi séjourner à L'Escale Vanille ?",
  "Your Home Away from Home in Tahiti": "Votre chez-vous à Tahiti",
  "Your Peaceful Escape in Tahiti": "Votre escale paisible à Tahiti",
  "Your Peaceful Stay Near Tahiti-Faa'a Airport":
    "Votre séjour paisible près de l'aéroport de Tahiti-Faa'a",
  "Your Tahitian Escape Awaits": "Votre escapade tahitienne vous attend",
  "View All Accommodation": "Voir tous les hébergements",
  "View Apartments": "Voir les appartements",
  "View nearby map": "Voir la carte des environs",
  "Verified amenities published for this property.":
    "Équipements vérifiés publiés pour cet établissement.",
  "Bright, air-conditioned self-catering stays featuring private bathrooms, kitchenettes, free Wi-Fi, and access to the tropical garden.":
    "Des appartements lumineux, climatisés et indépendants avec salle de bain privative, kitchenette, Wi-Fi gratuit et accès au jardin tropical.",
  "Calm island surroundings paired with practical everyday amenities.":
    "Un cadre insulaire paisible associé à des équipements pratiques au quotidien.",
  "Choose your self-catering apartment in Fa'a'ā and plan a restful stay just 500 metres from Tahiti-Faa'a International Airport.":
    "Choisissez votre appartement indépendant à Fa'a'ā et préparez un séjour reposant à seulement 500 mètres de l'aéroport international de Tahiti-Faa'a.",
  "Contact our team directly for availability, airport proximity details, and recommendations for Tahiti.":
    "Contactez notre équipe directement pour les disponibilités, les informations d'accès à l'aéroport et nos recommandations sur Tahiti.",
  "Contact us directly for availability and tailored arrival support.":
    "Contactez-nous directement pour les disponibilités et un accompagnement personnalisé à votre arrivée.",
  "Discover our published self-catering stays, each offering comfortable independent accommodation and direct local support.":
    "Découvrez nos appartements indépendants publiés, offrant un confort autonome et un accompagnement local direct.",
  "Discover our self-catering apartments, peaceful surroundings and the beauty of Tahiti through our carefully curated photo collection.":
    "Découvrez nos appartements indépendants, notre cadre paisible et la beauté de Tahiti à travers notre galerie photo.",
  "Every air-conditioned apartment includes a private bathroom, free high-speed Wi-Fi, and a practical kitchenette so you can prepare fresh market produce and enjoy independent holiday living at your own pace.":
    "Chaque appartement climatisé comprend une salle de bain privative, le Wi-Fi haut débit gratuit et une kitchenette pratique pour cuisiner les produits frais du marché et profiter de votre séjour à votre rythme.",
  "Explore our apartments and find your ideal stay in Tahiti.":
    "Découvrez nos appartements et trouvez votre séjour idéal à Tahiti.",
  "Explore our sunlit apartments, private bathrooms, garden seating, and everyday surroundings in Fa'a'ā.":
    "Découvrez nos appartements lumineux, salles de bain privatives, coin jardin et cadre quotidien à Fa'a'ā.",
  "Explore published accommodation categories available at this location.":
    "Découvrez les catégories d'hébergement disponibles à cette adresse.",
  "Get in touch with L'Escale Vanille in Fa'a'ā, Tahiti for accommodation enquiries, reservations, and arrival information.":
    "Contactez L'Escale Vanille à Fa'a'ā, Tahiti pour vos demandes d'hébergement, réservations et informations d'arrivée.",
  "500 metres (about a 7-minute walk) from Tahiti-Faa'a International Airport, with straightforward access to Papeete's waterfront, markets, and coastal routes.":
    "À 500 mètres (environ 7 minutes à pied) de l'aéroport international de Tahiti-Faa'a, avec un accès facile au front de mer, aux marchés et aux routes côtières de Papeete.",
  "2 Aroa Aline, 98702 Fa'a'ā, Tahiti, French Polynesia — just 500 metres from the international terminal.":
    "2 Aroa Aline, 98702 Fa'a'ā, Tahiti, Polynésie française — à seulement 500 mètres du terminal international.",

  // Experiences & Categories
  "Tahiti-Faa'a International Airport": "Aéroport international de Tahiti-Faa'a",
  "International Airport": "Aéroport international",
  "Papeete Town Center": "Centre-ville de Papeete",
  "Town Center & Waterfront": "Centre-ville & front de mer",
  "Local Market & Crafts": "Marché local & artisanat",
  "Vaima Shopping Center": "Centre Vaima",
  "Shopping & Dining": "Boutiques & restauration",
  "Point Venus, Mahina": "Pointe Vénus, Mahina",
  "Lighthouse & Black-Sand Beach": "Phare & plage de sable noir",
  "Fautaua Waterfall": "Cascade de Fautaua",
  "Valley & Waterfall Hike": "Vallée & randonnée vers la cascade",

  // Remaining FAQ Questions
  "How can I book directly with L'Escale Vanille?":
    "Comment réserver directement auprès de L'Escale Vanille ?",
  "What are your check-in and check-out arrangements?":
    "Quelles sont les modalités d'arrivée et de départ ?",
  "Can I request an early or late arrival?":
    "Puis-je demander une arrivée anticipée ou tardive ?",
  "How can I enquire about airport transportation?":
    "Comment me renseigner sur le transfert aéroport ?",
  "Are pets allowed at the property?":
    "Les animaux de compagnie sont-ils acceptés ?",
  "How can I modify an existing reservation or ask about cancellation conditions?":
    "Comment modifier une réservation existante ou connaître les conditions d'annulation ?",
  "How can I obtain directions or speak to someone directly?":
    "Comment obtenir l'itinéraire ou parler directement à quelqu'un ?",
  "What can I do near L'Escale Vanille?":
    "Que faire à proximité de L'Escale Vanille ?",
  "How far is the property from Tahiti-Faa'a Airport?":
    "À quelle distance se trouve l'établissement de l'aéroport de Tahiti-Faa'a ?",
  "How can I travel from Fa'a'ā to Papeete?":
    "Comment se rendre de Fa'a'ā à Papeete ?",
  "What can I do during a short Tahiti stopover?":
    "Que faire lors d'une courte escale à Tahiti ?",
  "Are beaches accessible from the property?":
    "Les plages sont-elles accessibles depuis l'établissement ?",
  "Where can I explore local markets and shopping in Tahiti?":
    "Où découvrir les marchés locaux et faire du shopping à Tahiti ?",
  "Can hosts Francky and Tevahine assist with local recommendations or transport?":
    "Francky et Tevahine peuvent-ils aider avec des recommandations locales ou le transport ?",
  "Are the attractions and itineraries organized tours by L'Escale Vanille?":
    "Les attractions et itinéraires sont-ils des excursions organisées par L'Escale Vanille ?",
  "How far is L'Escale Vanille from Tahiti-Faa'a Airport?":
    "À quelle distance se trouve L'Escale Vanille de l'aéroport de Tahiti-Faa'a ?",
  "What accommodation options are available?":
    "Quels types d'hébergement sont disponibles ?",
  "Do the apartments have private bathrooms?":
    "Les appartements disposent-ils de salles de bain privatives ?",
  "Are self-catering facilities available?":
    "Des équipements pour cuisiner sont-ils disponibles ?",
  "Is the accommodation suitable for overnight transit stays?":
    "L'hébergement convient-il aux séjours de transit d'une nuit ?",
  "What are the check-in and check-out times?":
    "Quels sont les horaires d'arrivée et de départ ?",
  "How far is the property from Papeete?":
    "À quelle distance se trouve l'établissement de Papeete ?",
  "How can guests enquire or book directly with L'Escale Vanille?":
    "Comment se renseigner ou réserver directement auprès de L'Escale Vanille ?",
  "Do both apartments have private bathrooms?":
    "Les deux appartements disposent-ils d'une salle de bain privative ?",
  "Are the kitchenettes private or shared?":
    "Les kitchenettes sont-elles privatives ou partagées ?",
  "Are the apartments air-conditioned and equipped with Wi-Fi?":
    "Les appartements sont-ils climatisés et équipés du Wi-Fi ?",
  "Is on-site parking available for guests?":
    "Un parking sur place est-il disponible pour les voyageurs ?",
  "How can guests check apartment availability and book directly?":
    "Comment vérifier les disponibilités et réserver directement ?",
};

/**
 * Translates an English string to natural French when `locale === "fr"` and
 * an exact curated translation exists. Falls back gracefully to the original
 * string (e.g. proper nouns, addresses, custom client copy not yet translated).
 */
export function translateText(
  text: string | null | undefined,
  locale: PublicLocale
): string {
  if (!text) return "";
  if (locale !== "fr") return text;
  const trimmed = text.trim();
  if (!trimmed) return text;
  const exact = EXACT_FR_MAP[trimmed];
  if (exact) return exact;

  // Dynamic patterns commonly emitted by CMS cards & specs
  const upToGuests = trimmed.match(/^Up to (\d+) guests?$/i);
  if (upToGuests) {
    const n = Number(upToGuests[1]);
    return `Jusqu'à ${n} ${n === 1 ? "personne" : "personnes"}`;
  }
  const roomsAt = trimmed.match(/^Rooms at (.+)$/i);
  if (roomsAt) return `Appartements à ${roomsAt[1]}`;
  const aboutName = trimmed.match(/^About (.+)$/i);
  if (aboutName) return `À propos de ${aboutName[1]}`;
  const licence = trimmed.match(/^Licence:\s*(.+)$/i);
  if (licence) return `Licence : ${licence[1]}`;

  return text;
}
