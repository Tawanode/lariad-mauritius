import {
  Bath,
  BedDouble,
  Bike,
  Car,
  Check,
  CigaretteOff,
  Clock,
  Languages,
  PawPrint,
  Plane,
  ShieldCheck,
  Sparkles,
  Trees,
  UtensilsCrossed,
  Wifi,
  Wind,
} from "lucide-react";

interface AmenityIconProps {
  iconKey?: string | null;
  className?: string;
  strokeWidth?: number;
}

export default function AmenityIcon({
  iconKey,
  className = "w-5 h-5",
  strokeWidth = 1.6,
}: AmenityIconProps) {
  switch (iconKey) {
    case "plane":
      return <Plane className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case "utensils-crossed":
      return <UtensilsCrossed className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case "bath":
      return <Bath className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case "wind":
      return <Wind className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case "wifi":
      return <Wifi className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case "car":
      return <Car className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case "bike":
      return <Bike className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case "trees":
      return <Trees className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case "sparkles":
      return <Sparkles className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case "clock":
      return <Clock className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case "shield-check":
      return <ShieldCheck className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case "bed-double":
      return <BedDouble className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case "cigarette-off":
      return <CigaretteOff className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case "paw-print":
      return <PawPrint className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    case "languages":
      return <Languages className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
    default:
      return <Check className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
  }
}
