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
    id: "vanira-iti",
    name: "Vanira Iti",
    description:
      "Ground-floor self-catering apartment at L'Escale Vanille sleeping up to 4 guests with 1 bedroom, 1 private bathroom, and 2 double beds",
    capacity: "Sleeps up to 4 Guests",
    size: "Ground Floor Apartment",
    bedConfig: "2 Double Beds",
    image: "/images/lescale-vanille-studio-bedroom.webp",
    amenities: [
      "1 Bedroom with 2 double beds",
      "1 Private bathroom",
      "Air conditioning",
      "Self-catering kitchenette",
      "Free Wi-Fi",
    ],
    price: "Ground Floor • Max 4 Guests",
  },
  {
    id: "vanira-nui",
    name: "Vanira Nui",
    description:
      "Upstairs self-catering apartment at L'Escale Vanille sleeping up to 4 guests with 1 bedroom, 1 private bathroom, and 2 double beds",
    capacity: "Sleeps up to 4 Guests",
    size: "Upstairs Apartment",
    bedConfig: "2 Double Beds",
    image: "/images/lescale-vanille-one-bedroom-apartment.webp",
    amenities: [
      "1 Bedroom with 2 double beds",
      "1 Private bathroom",
      "Air conditioning",
      "Self-catering kitchenette",
      "Free Wi-Fi",
    ],
    price: "Upstairs • Max 4 Guests",
  },
];
