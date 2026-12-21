import { Plane, UtensilsCrossed, Bath, Wind, Wifi, Car } from "lucide-react";

const amenities = [
  {
    icon: Plane,
    label: "500 m from Airport",
  },
  {
    icon: UtensilsCrossed,
    label: "Self-Catering Kitchenettes",
  },
  {
    icon: Bath,
    label: "Private Bathrooms",
  },
  {
    icon: Wind,
    label: "Air Conditioning",
  },
  {
    icon: Wifi,
    label: "Free High-Speed Wi-Fi",
  },
  {
    icon: Car,
    label: "Free On-Site Parking",
  },
];

export default function Highlights() {
  return (
    <section
      id="home-highlights"
      aria-label="Property amenities and highlights"
      className="bg-[#F8F5EE] border-b border-[#E6D4B7]/60 py-8 md:py-10"
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
        <ul
          role="list"
          aria-label="Property amenities"
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-y-6 gap-x-4 lg:gap-0 lg:divide-x lg:divide-[#E6D4B7]/55"
        >
          {amenities.map((amenity) => {
            const Icon = amenity.icon;
            return (
              <li
                key={amenity.label}
                className="flex flex-col items-center justify-center text-center gap-2.5 px-3 py-1"
              >
                <Icon
                  className="w-7 h-7 text-[#263E32] shrink-0"
                  strokeWidth={1.35}
                  aria-hidden="true"
                />
                <span className="font-button text-[13px] sm:text-sm font-medium text-[#232923] leading-snug">
                  {amenity.label}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
