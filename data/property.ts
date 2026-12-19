export interface PropertyDetails {
  name: string;
  altName: string;
  tagline: string;
  propertyType: string;
  totalRooms: number;
  rating: string;
  phone: string;
  phoneRaw: string;
  phoneDigits: string;
  whatsAppUrl: string;
  address: string;
  shortAddress: string;
  locality: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  googleMapsDirectionsUrl: string;
  checkIn: string;
  checkOut: string;
  languages: string;
  houseRules: string[];
}

export interface PropertyPolicy {
  id: string;
  title: string;
  description: string;
}

export const propertyDetails: PropertyDetails = {
  name: "L'Escale Vanille - 500m de l'aéroport",
  altName: "L'Escale Vanille Faa'a Tahiti",
  tagline:
    "Self-catering holiday apartments in Faa'a, Tahiti — just 500 m from Tahiti-Faa'a International Airport",
  propertyType: "Self-Catering Holiday Apartments (License 4801DTO-MT)",
  totalRooms: 2,
  rating:
    "8.2/10 'Very Good' across 184 reviews on Booking.com (9.3/10 Staff, 9.1/10 Location), 4.7/5 on Google Hotels",
  phone: "+689 89 73 55 76",
  phoneRaw: "+68989735576",
  phoneDigits: "68989735576",
  whatsAppUrl: "https://wa.me/68989735576",
  address: "2 Aroa Aline, 98702 Faa'a, Tahiti, French Polynesia",
  shortAddress: "2 Aroa Aline, 98702 Faa'a, Tahiti, French Polynesia",
  locality: "2 Aroa Aline",
  city: "Faa'a",
  region: "Tahiti, French Polynesia",
  postalCode: "98702",
  country: "French Polynesia",
  googleMapsDirectionsUrl:
    "https://www.google.com/maps/search/?api=1&query=2+Aroa+Aline+98702+Faa%27a+Tahiti+French+Polynesia",
  checkIn: "Flexible – on request",
  checkOut: "Flexible – on request",
  languages: "English and French",
  houseRules: [
    "No minimum age for check-in",
    "Strictly no bachelor/bachelorette or loud parties",
    "Non-smoking apartments (designated outdoor smoking areas provided)",
    "Pets allowed upon request (additional charges may apply)",
    "Quiet residential atmosphere — please respect fellow travelers and neighbors",
    "Free private on-site parking and bicycle parking",
  ],
};

export const propertyPolicies: PropertyPolicy[] = [
  {
    id: "check-in-out",
    title: "Check-in & Check-out",
    description:
      "Check-in and check-out are flexible upon request and arranged in advance. Please share your expected arrival time when enquiring so we can confirm availability for your schedule.",
  },
  {
    id: "smoking",
    title: "Smoking Policy",
    description:
      "All apartments are strictly non-smoking to keep interiors fresh for every guest. Designated outdoor smoking areas are available on the property.",
  },
  {
    id: "pets",
    title: "Pet Policy",
    description:
      "Pets are allowed upon prior request and approval. Additional charges may apply, so please mention your pet before confirming a reservation.",
  },
  {
    id: "house-rules",
    title: "House Rules",
    description:
      "No minimum age requirement for check-in. Bachelor/bachelorette parties and loud events are strictly prohibited to preserve the quiet residential neighbourhood.",
  },
  {
    id: "parking-arrival",
    title: "Parking & Arrival Arrangements",
    description:
      "Free private on-site parking and bicycle parking are available for guests. Airport shuttle service and car or scooter rental assistance can be enquired about in advance (subject to confirmation).",
  },
  {
    id: "reservations-languages",
    title: "Reservations & Languages",
    description:
      "Direct enquiries are handled in English and French. For modification requests, cancellation terms, or specific stay conditions, please contact us directly before booking.",
  },
];

export const siteSeoDefaults = {
  siteName: "L'Escale Vanille - 500m de l'aéroport",
  defaultTitle: "L'Escale Vanille | Accommodation Near Tahiti Airport",
  defaultDescription:
    "Stay at L'Escale Vanille in Fa'a'ā, Tahiti. Discover self-catering apartments with private bathrooms, just 500 metres from Tahiti-Faa'a Airport.",
  ogImage: "/images/lescale-vanille-exterior.webp",
  geo: {
    latitude: -17.5639439,
    longitude: -149.6113579,
  },
};
