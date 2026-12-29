import * as React from "react";
import {
  Briefcase,
  Car,
  Compass,
  Globe,
  Hotel,
  MapPin,
  Plane,
  Ship,
  Ticket,
  Train,
} from "lucide-react";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  hotel: Hotel,
  car: Car,
  plane: Plane,
  ship: Ship,
  train: Train,
  compass: Compass,
  briefcase: Briefcase,
  globe: Globe,
  "map-pin": MapPin,
  ticket: Ticket,
};

export function getTravelServiceIcon(
  iconKey?: string | null,
): React.ComponentType<{ className?: string }> {
  if (!iconKey) return Globe;
  return ICON_MAP[iconKey.trim().toLowerCase()] ?? Globe;
}
