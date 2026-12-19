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
    description:
      "A bright self-catering studio apartment ideal for couples or solo travelers. Features a comfortable double bed, air conditioning, a private bathroom with shower and a kitchenette for simple meals",
    capacity: "Sleeps 2 Guests",
    size: "Studio Apartment",
    bedConfig: "1 Double Bed",
    image: "/images/lescale-vanille-studio-bedroom.webp",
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
    description:
      "Perfect for small families or groups, our self-catering one-bedroom apartment sleeps up to 4 guests with 1 double bed and 2 sofa beds, a private bathroom with bath/shower and a fully equipped kitchenette",
    capacity: "Sleeps up to 4 Guests",
    size: "One-Bedroom Layout",
    bedConfig: "1 Double Bed + 2 Sofa Beds",
    image: "/images/lescale-vanille-one-bedroom-apartment.webp",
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
