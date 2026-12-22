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
