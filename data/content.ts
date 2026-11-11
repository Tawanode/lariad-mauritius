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
    id: "junior-suite-mountain-view",
    name: "Junior Suite with Mountain View",
    description: "Enjoy a spacious suite with a comfortable sleeping arrangement and scenic mountain surroundings. Designed for families or small groups, this room offers space to relax indoors and enjoy the outdoors from its private balcony or terrace.",
    capacity: "Up to 4 Adults",
    size: "Spacious Suite with Balcony",
    bedConfig: "1 King Bed & 1 Queen Bed",
    image: "/images/junior_suite_mountain_view.jpg",
    amenities: [
      "1 King Bed & 1 Queen Bed",
      "Private en-suite bathroom",
      "Hot-water shower",
      "Private balcony or terrace",
      "Scenic mountain views",
      "Outdoor seating space",
      "Free Wi-Fi",
      "Electric kettle",
      "Fan",
      "Clothes rack or wardrobe",
      "Towels & free toiletries"
    ],
    price: "Rates in LKR • Enquire for Dates"
  },
  {
    id: "family-room",
    name: "Family Room",
    description: "A comfortable accommodation option for families and small groups, offering a practical layout, private facilities, and space to unwind after exploring the Ella region.",
    capacity: "Families & Small Groups",
    size: "Spacious Family Layout",
    bedConfig: "Multiple Bed Configuration",
    image: "/images/deluxe_family_room.jpg",
    amenities: [
      "Comfortable family bedding",
      "Private en-suite bathroom",
      "Hot-water shower",
      "Scenic hill & garden views",
      "Seating area",
      "Free Wi-Fi",
      "Electric kettle",
      "Fan",
      "Clothes rack or wardrobe",
      "Towels & free toiletries"
    ],
    price: "Rates in LKR • Enquire for Dates"
  }
];

export const categorizedAmenities = {
  internet: ["Free Wi-Fi"],
  kitchen: [
    "Electric kettle",
    "Tea and coffee preparation (where confirmed)",
    "Dining facilities (where provided)"
  ],
  bathroom: [
    "Private en-suite bathroom",
    "Hot-water shower",
    "Towels",
    "Free toiletries (where provided)"
  ],
  parking: [
    "On-site private parking (subject to confirmed availability and conditions)"
  ],
  rooms: [
    "Seating area (where provided)",
    "Private balcony or terrace (where provided)",
    "Outdoor furniture (where provided)",
    "Dining table (where provided)",
    "Fan",
    "Clothes rack or wardrobe",
    "Writing desk (where provided)",
    "Lockbox or safe (where provided)"
  ],
  outdoors: [
    "Mountain scenery",
    "Private outdoor relaxation space",
    "Outdoor dining area (where available)"
  ],
  dining: [
    "Breakfast service",
    "Local and Asian breakfast options",
    "Sri Lankan meals (where confirmed by the property)"
  ],
  services: [
    "Local sightseeing information",
    "Assistance with transportation arrangements (where offered)"
  ]
};

export const amenitiesList = [
  "Panoramic Mountain Views",
  "Private Balcony or Terrace",
  "Complimentary Breakfast Options",
  "Free Wi-Fi",
  "On-Site Private Parking",
  "Attached Bathrooms with Hot Water",
  "Spacious Family-Friendly Suites",
  "Electric Kettle & Tea Preparation",
  "Warm Local Sri Lankan Hospitality"
];

export const experiences = [
  {
    id: "ella-rock",
    title: "Ella Rock Hiking",
    description: "Discover a popular hiking destination known for its scenic hill-country views. Published route distance varies between approx. 2.2 km to 4.6 km depending on the starting trail and route taken.",
    image: "/images/ella_hiking.jpg",
    distance: "2.2 – 4.6 km",
    type: "Hiking & Adventure"
  },
  {
    id: "ravanas-cave",
    title: "Ravana's Cave",
    description: "Explore a well-known local cave steeped in regional history and legends, situated in the hills near the Karandagolla area.",
    image: "/images/Kithal-Ella-Falls-4.jpg",
    distance: "Approx. 3.1 km",
    type: "History & Legend"
  },
  {
    id: "demodara-nine-arch-bridge",
    title: "Demodara Nine Arch Bridge",
    description: "Visit the iconic colonial-era railway bridge surrounded by lush green tea valleys, one of the most celebrated landmarks in the Ella region.",
    image: "/images/Train_crossing_Nine_Arch_Bridge.jpg",
    distance: "Approx. 12 km (route verification)",
    type: "Iconic Landmark"
  },
  {
    id: "ella-town",
    title: "Ella Town Centre & Cafes",
    description: "Explore restaurants, cafes, shops, and local services. Ella Sun Star Guest House is situated outside the busiest part of Ella in Uva Karandagolla, with local transport convenient for travel.",
    image: "/images/ella_centre.jpg",
    distance: "Short transport ride",
    type: "Town & Dining"
  },
  {
    id: "ella-spice-garden",
    title: "Ella Spice Garden",
    description: "Discover native spices, Sri Lankan culinary herbs, and informative garden tours showcasing the agricultural heritage of the hill country.",
    image: "/images/cooking_classes.jpg",
    distance: "Route verification pending",
    type: "Nature & Culture"
  },
  {
    id: "ella-railway-station",
    title: "Ella Railway Station",
    description: "Access Sri Lanka's renowned scenic railway network connecting Ella through the misty mountains, tea estates, and highland passes.",
    image: "/images/ella_railway_station.jpg",
    distance: "Town Centre Rail Link",
    type: "Scenic Railway"
  },
  {
    id: "ravana-falls",
    title: "Ravana Falls",
    description: "Admire one of Sri Lanka's most celebrated waterfalls cascading over steep rocks, easily accessible along the scenic valley road below Ella.",
    image: "/images/Kithal-Ella-Falls-4.jpg",
    distance: "Scenic Valley Route",
    type: "Waterfalls & Nature"
  },
  {
    id: "little-adams-peak",
    title: "Little Adam's Peak",
    description: "A rewarding, accessible hike through green tea estates opening into sweeping panoramic views over the Ella Gap and mountain ranges.",
    image: "/images/Little_Adams_Peak.jpg",
    distance: "Nearby Scenic Trail",
    type: "Panoramas & Trails"
  }
];

export const gallery = [
  { src: "/images/ella_sun_star_exterior.jpg", alt: "Mountain-view exterior of Ella Sun Star Guest House in Uva Karandagolla, Ella", category: "Property" },
  { src: "/images/ella_sun_star_balcony.jpg", alt: "Private balcony overlooking the green hills of Ella at Ella Sun Star Guest House", category: "Property" },
  { src: "/images/junior_suite_mountain_view.jpg", alt: "Junior suite with King and Queen beds at Ella Sun Star Guest House", category: "Rooms" },
  { src: "/images/deluxe_family_room.jpg", alt: "Comfortable Family Room accommodation at Ella Sun Star Guest House", category: "Rooms" },
  { src: "/images/sun_star_bathroom.png", alt: "Private attached bathroom with hot-water shower at Ella Sun Star Guest House", category: "Rooms" },
  { src: "/images/cooking_classes.jpg", alt: "Breakfast served at Ella Sun Star Guest House in Ella, Sri Lanka", category: "Dining" },
  { src: "/images/Train_crossing_Nine_Arch_Bridge.jpg", alt: "Train crossing Demodara Nine Arch Bridge near Ella", category: "Experiences" },
  { src: "/images/Little_Adams_Peak.jpg", alt: "Panoramic view from Little Adam's Peak near Ella, Sri Lanka", category: "Views" },
  { src: "/images/tea_plantations_ella.jpg", alt: "Green hill-country tea plantation scenery around Ella", category: "Views" },
  { src: "/images/Kithal-Ella-Falls-4.jpg", alt: "Ravana Falls scenic attraction in the Ella area", category: "Views" },
  { src: "/images/ella_railway_station.jpg", alt: "Historic Ella Railway Station in Sri Lanka", category: "Experiences" },
  { src: "/images/ella_centre.jpg", alt: "Ella town center with local dining and cafes", category: "Experiences" }
];

export const reviews = [
  {
    name: "Verified Traveler",
    location: "Booking.com Review",
    rating: 5,
    score: "10/10",
    text: "The mountain views from our private balcony were absolutely stunning! The suite was spacious, spotlessly clean, and having both a King and Queen bed was perfect for our stay. The host was exceptionally warm and helpful, and breakfast in the morning was fresh and delicious. A peaceful gem outside the busy town center."
  },
  {
    name: "Hill Country Explorer",
    location: "Airbnb Guest Review",
    rating: 5,
    score: "Superhost Stay",
    text: "Ella Sun Star Guest House in Uva Karandagolla was a wonderful place to relax. Peaceful hillside setting, comfortable beds, reliable hot water, and helpful guidance for visiting Ravana's Cave, Ella Rock, and the Nine Arch Bridge. Truly welcoming Sri Lankan hospitality!"
  },
  {
    name: "Family Stay",
    location: "Booking.com Review",
    rating: 5,
    score: "10/10 Exceptional",
    text: "Clean, quiet, and comfortable rooms with wonderful green mountain views. The host went out of his way to make sure we had everything we needed and helped arrange local transport. We loved sitting on the terrace with Ceylon tea every evening."
  }
];

export const propertyDetails = {
  name: "Ella Sun Star Guest House",
  altName: "Sun Star - Ella Hotel",
  category: "3-star guest house / boutique bed-and-breakfast",
  starRating: 3,
  address: "12th Mile Post, Uva Karandagolla, Ella, Sri Lanka",
  phone: "+94 77 426 0499",
  phoneRaw: "+94774260499",
  country: "Sri Lanka",
  currency: "Sri Lankan Rupees (LKR / Rs.)",
  googleSearchUrl: "https://www.google.com/search?kgmid=%2Fg%2F11zhn4frx2",
  bookingUrl: "https://www.booking.com/hotel/lk/sun-star-guest-house.html",
  agodaUrl: "https://www.agoda.com/sun-star-guest-house/hotel/ella-lk.html",
  airbnbUrl: "https://www.airbnb.com/rooms/1514239694655668643",
  whatsAppUrl: "https://wa.me/94774260499"
};
