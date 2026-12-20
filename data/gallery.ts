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
    src: "/images/lescale-vanille-exterior.webp",
    alt: "Tropical exterior and garden approach of L'Escale Vanille surrounded by palm trees in Fa'a'ā, Tahiti",
    caption: "Property Exterior & Tropical Setting",
    category: "Property & Exterior",
    featured: true,
  },
  {
    id: "apartment-bedroom",
    src: "/images/lescale-vanille-studio-bedroom.webp",
    alt: "Apartment bedroom with double bed and air conditioning at L'Escale Vanille in Fa'a'ā, Tahiti",
    caption: "Apartment — Bedroom",
    category: "Vanira Iti",
  },
  {
    id: "apartment-sleeping-area",
    src: "/images/lescale-vanille-one-bedroom-apartment.webp",
    alt: "Apartment sleeping area accommodating up to four guests at L'Escale Vanille in Fa'a'ā, Tahiti",
    caption: "Apartment — Sleeping Area",
    category: "Vanira Nui",
  },
  {
    id: "private-bathroom",
    src: "/images/lescale-vanille-private-bathroom.webp",
    alt: "Private en-suite bathroom with hot-water shower, vanity, and fresh towels at L'Escale Vanille",
    caption: "Private Apartment Bathroom",
    category: "Facilities & Amenities",
  },
  {
    id: "private-kitchenette",
    src: "/images/lescale-vanille-kitchenette.webp",
    alt: "Practical self-catering kitchenette and dining space equipped for simple meals at L'Escale Vanille",
    caption: "Self-Catering Kitchenette & Dining",
    category: "Facilities & Amenities",
  },
  {
    id: "covered-walkway",
    src: "/images/lescale-vanille-terrace-walkway.webp",
    alt: "Covered outdoor terrace walkway framed by lush greenery overlooking the calm residential grounds",
    caption: "Covered Outdoor Terrace",
    category: "Property & Exterior",
  },
  {
    id: "tropical-garden",
    src: "/images/lescale-vanille-tropical-garden.webp",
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
