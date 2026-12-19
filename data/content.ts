export interface Room {
  id: string;
  name: string;
  description: string;
  capacity: string;
  size: string;
  bedConfig: string;
  image: string;
  amenities: string[];
  price: string;
}

export const rooms: Room[] = [
  {
    id: "studio-apartment",
    name: "Self-Catering Studio Apartment",
    description: "A bright self-catering studio apartment ideal for couples or solo travelers. Features a comfortable double bed, air conditioning, a private bathroom with shower and a kitchenette for simple meals",
    capacity: "Sleeps 2 Guests",
    size: "Studio Apartment",
    bedConfig: "1 Double Bed",
    image: "/images/secret_bay_double_room.jpg",
    amenities: [
      "1 Double bed with fresh linens",
      "Private bathroom with shower",
      "Air conditioning",
      "Kitchenette for simple meals",
      "Complimentary toiletries & towels",
      "Free high-speed Wi-Fi",
    ],
    price: "Studio • Best Direct Rate",
  },
  {
    id: "one-bedroom-apartment",
    name: "One-Bedroom Holiday Apartment",
    description: "Perfect for small families or groups, our self-catering one-bedroom apartment sleeps up to 4 guests with 1 double bed and 2 sofa beds, a private bathroom with bath/shower and a fully equipped kitchenette",
    capacity: "Sleeps up to 4 Guests",
    size: "One-Bedroom Layout",
    bedConfig: "1 Double Bed + 2 Sofa Beds",
    image: "/images/secret_bay_family_room.jpg",
    amenities: [
      "1 Double bed & 2 sofa beds (sleeps up to 4)",
      "Private bathroom with bath/shower",
      "Air conditioning",
      "Kitchenette for simple meals",
      "Complimentary toiletries & towels",
      "Free high-speed Wi-Fi",
    ],
    price: "One-Bedroom • Best Direct Rate",
  },
];

export const categorizedAmenities = {
  sharedKitchenGarden: [
    "Self-catering kitchenette in each apartment",
    "Tropical garden with palm trees and outdoor seating",
    "Relaxing lounging space to unwind after your flight",

  ],
  connectivityParking: [
    "Free high-speed Wi-Fi throughout all apartments & common areas",
    "Free private on-site parking for guest vehicles",
    "Dedicated on-site bicycle parking"
  ],
  guestServices: [
    "Weekly housekeeping for a fresh, comfortable stay",
    "Private & express check-in and check-out service",
    "Local recommendations for Tahiti & Moorea excursions"
  ],
  transportSafety: [
    "Airport shuttle service to/from Tahiti-Faa'a International Airport (500 m)",
    "Car and scooter rental assistance",
    "24/7 CCTV surveillance outside the property & in common areas",

  ]
};

export const amenitiesList = [
  "Self-Catering Apartments with Air Conditioning & Private Bathrooms",
  "Kitchenette in Each Apartment for Simple Meals",
  "Tropical Garden with Outdoor Seating & Lounging Spaces",
  "Free High-Speed Wi-Fi Throughout the Property",
  "Free Private On-Site Parking & Bicycle Parking",
  "500 m (about a 7-minute walk) from Tahiti-Faa'a International Airport",
  "Easy Access to Papeete Town Center & Tahiti's West Coast",
  "Weekly Housekeeping & Express Check-In / Check-Out",
  "24/7 CCTV Security, Key Access & Airport Shuttle Assistance"
];

export const experiences = [
  {
    id: "tahiti-faa-a-airport",
    title: "Tahiti-Faa'a International Airport",
    description: "Just 500 m from the apartments — about a 7-minute walk — making arrivals and departures effortless.",
    image: "/images/tahiti_faaa_airport.webp",
    distance: "500 m (~7-min walk)",
    type: "International Airport",
  },
  {
    id: "papeete-town-center",
    title: "Papeete Town Center",
    description: "Discover the capital's waterfront, shops, cafés, and restaurants a short drive from Faa'a.",
    image: "/images/papeete_town_marina.webp",
    distance: "~7 km (12-min drive)",
  },
  {
    id: "marche-de-papeete",
    title: "Marché de Papeete",
    description: "Tahiti's vibrant central market for fresh produce, black pearls, vanilla, and local crafts.",
    image: "/images/marche_papeete.webp",
    distance: "~7 km (12-min drive)",

  },
  {
    id: "vaima-shopping-center",
    title: "Vaima Shopping Center",
    description: "Shops, restaurants, and duty-free boutiques in the heart of Papeete.",
    image: "/images/vaima_shopping.webp",
    distance: "~7 km (12-min drive)",

  },
  {
    id: "point-venus",
    title: "Point Venus, Mahina",
    description: "Historic lighthouse site and black sand beach on Tahiti's north-east coast.",
    image: "/images/pointe_venus.webp",
    distance: "~20 km (30-min drive)",

  },
  {
    id: "fautaua-waterfall",
    title: "Fautaua Waterfall",
    description: "A scenic hike through a lush Tahitian valley to one of the island's most impressive waterfalls.",
    image: "/images/fautaua_waterfall.webp",
    distance: "~12 km (20-min drive)",

  }
];

export interface GalleryItem {
  id: string;
  src: string;
  alt: string;
  caption: string;
  category: string;
  featured?: boolean;
}

export const gallery: GalleryItem[] = [
  {
    id: "property-exterior",
    src: "/images/secret_bay_exterior.webp",
    alt: "Tropical exterior and garden approach of L'Escale Vanille surrounded by palm trees in Fa'a'ā, Tahiti",
    caption: "Property Exterior & Tropical Setting",
    category: "Property & Exterior",
    featured: true,
  },
  {
    id: "studio-bedroom",
    src: "/images/secret_bay_double_room.webp",
    alt: "Double bed and bright garden-facing window inside the Self-Catering Studio Apartment at L'Escale Vanille",
    caption: "Studio Apartment — Bedroom",
    category: "Studio Apartment",
  },
  {
    id: "one-bedroom-layout",
    src: "/images/secret_bay_family_room.webp",
    alt: "One-Bedroom Holiday Apartment featuring sleeping arrangements for up to four guests at L'Escale Vanille",
    caption: "One-Bedroom Apartment — Sleeping Area",
    category: "One-Bedroom Apartment",
  },
  {
    id: "private-bathroom",
    src: "/images/secret_bay_bathroom.webp",
    alt: "Private en-suite bathroom with hot-water shower, vanity, and fresh towels at L'Escale Vanille",
    caption: "Private Apartment Bathroom",
    category: "Facilities & Amenities",
  },
  {
    id: "private-kitchenette",
    src: "/images/secret_bay_kitchen.webp",
    alt: "Practical self-catering kitchenette and dining space equipped for simple meals at L'Escale Vanille",
    caption: "Self-Catering Kitchenette & Dining",
    category: "Facilities & Amenities",
  },
  {
    id: "covered-walkway",
    src: "/images/secret_bay_balcony.webp",
    alt: "Covered outdoor terrace walkway framed by lush greenery overlooking the calm residential grounds",
    caption: "Covered Outdoor Terrace",
    category: "Property & Exterior",
  },
  {
    id: "tropical-garden",
    src: "/images/secret_bay_garden.webp",
    alt: "Shaded tropical garden and outdoor seating area surrounded by palms at L'Escale Vanille",
    caption: "Tropical Garden & Seating",
    category: "Property & Exterior",
  },
  {
    id: "tahiti-point-venus",
    src: "/images/pointe_venus.webp",
    alt: "Historic lighthouse overlooking the black-sand beach and bay at Point Venus in Mahina, Tahiti",
    caption: "Point Venus, Mahina — Tahiti Coast",
    category: "Tahiti Experiences",
    featured: true,
  },
  {
    id: "tahiti-papeete-waterfront",
    src: "/images/papeete_town_marina.webp",
    alt: "Papeete waterfront and marina framed by green volcanic hills in Tahiti, French Polynesia",
    caption: "Papeete Town Center & Waterfront",
    category: "Tahiti Experiences",
  },
  {
    id: "tahiti-marche-papeete",
    src: "/images/marche_papeete.webp",
    alt: "Vendors and visitors exploring produce, vanilla, and local crafts inside Marché de Papeete",
    caption: "Marché de Papeete",
    category: "Tahiti Experiences",
  },
  {
    id: "tahiti-vaima-shopping",
    src: "/images/vaima_shopping.webp",
    alt: "Vaima Shopping Center arcade with shops and cafés in central Papeete, Tahiti",
    caption: "Vaima Shopping Center, Papeete",
    category: "Tahiti Experiences",
  },
  {
    id: "tahiti-fautaua-waterfall",
    src: "/images/fautaua_waterfall.webp",
    alt: "Fautaua Waterfall plunging down a lush green volcanic cliffside in Tahiti, French Polynesia",
    caption: "Fautaua Waterfall Valley",
    category: "Tahiti Experiences",
  },
];

export const reviews = [
  {
    name: "Clean & Comfortable Apartments",
    location: "Google Guest Review",
    rating: 5,
    score: "5.0 / 5.0 Star Stay",
    text: "Well-maintained, exceptionally clean apartments with reliable air conditioning and spotless private bathrooms. Everything felt fresh, welcoming, and thoughtfully prepared after a long flight to Tahiti."
  },
  {
    name: "Quiet Yet Convenient Location",
    location: "Google Guest Review",
    rating: 5,
    score: "Perfect Location Near the Airport",
    text: "Tucked in a quiet residential area of Faa'a, yet only 500 m from Tahiti-Faa'a International Airport. The perfect balance between peaceful rest and travel convenience."
  },
  {
    name: "Warm & Attentive Hosts",
    location: "Google Guest Review",
    rating: 5,
    score: "Attentive & Caring Hosts",
    text: "Francky and Tevahine are incredibly attentive, kind, and helpful, making our Tahiti stay completely effortless. From local tips to airport transfers, staying at L'Escale Vanille felt like visiting family."
  }
];

export const propertyDetails = {
  name: "L'Escale Vanille - 500m de l'aéroport",
  altName: "L'Escale Vanille Faa'a Tahiti",
  tagline: "Self-catering holiday apartments in Faa'a, Tahiti — just 500 m from Tahiti-Faa'a International Airport",
  propertyType: "Self-Catering Holiday Apartments (License 4801DTO-MT)",
  totalRooms: 2,
  rating: "8.2/10 'Very Good' across 184 reviews on Booking.com (9.3/10 Staff, 9.1/10 Location), 4.7/5 on Google Hotels",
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
  googleMapsDirectionsUrl: "https://www.google.com/maps/search/?api=1&query=2+Aroa+Aline+98702+Faa%27a+Tahiti+French+Polynesia",
  checkIn: "Flexible – on request",
  checkOut: "Flexible – on request",
  languages: "English and French",
  houseRules: [
    "No minimum age for check-in",
    "Strictly no bachelor/bachelorette or loud parties",
    "Non-smoking apartments (designated outdoor smoking areas provided)",
    "Pets allowed upon request (additional charges may apply)",
    "Quiet residential atmosphere — please respect fellow travelers and neighbors",
    "Free private on-site parking and bicycle parking"
  ]
};
