"use client";

import * as React from "react";
import { Compass, Ship, Waves, HeartHandshake, ArrowRight, Bike, Car, Anchor } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";

export type TourCreationType =
  | "TOUR_PACKAGE"
  | "AQUATHRILL"
  | "JETSKI"
  | "ATV"
  | "BUGGY"
  | "SIREY_ELEPHANTS"
  | "CATAMARAN";

export interface TourTypeOption {
  type: TourCreationType;
  title: string;
  badge?: string;
  description: string;
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
  borderColor: string;
  hoverBorderColor: string;
}

export const TOUR_CREATION_OPTIONS: TourTypeOption[] = [
  {
    type: "TOUR_PACKAGE",
    title: "Tour Package",
    badge: "Standard",
    description: "Create standard island, cultural, or sight-seeing day tours with per-person adult & child pricing tiers.",
    icon: <Compass className="h-6 w-6" />,
    iconBg: "bg-emerald-50",
    iconColor: "text-emerald-700",
    borderColor: "border-[#E5EAED]",
    hoverBorderColor: "hover:border-emerald-500 hover:ring-1 hover:ring-emerald-500",
  },
  {
    type: "AQUATHRILL",
    title: "AquaThrill",
    badge: "Speedboat Charter",
    description: "Create AquaThrill self-drive speedboat packages with 12/14/17 Ft boat variants, departure sessions, and pickup zones.",
    icon: <Ship className="h-6 w-6" />,
    iconBg: "bg-[#E8F8F5]",
    iconColor: "text-[#176779]",
    borderColor: "border-[#176779]/20",
    hoverBorderColor: "hover:border-[#176779] hover:ring-1 hover:ring-[#176779]",
  },
  {
    type: "JETSKI",
    title: "Jetski Package",
    badge: "Watersports",
    description: "Create jet ski tours, island safari packages, and guided watersport adventures with vehicle-based pricing.",
    icon: <Waves className="h-6 w-6" />,
    iconBg: "bg-sky-50",
    iconColor: "text-sky-700",
    borderColor: "border-[#E5EAED]",
    hoverBorderColor: "hover:border-sky-500 hover:ring-1 hover:ring-sky-500",
  },
  {
    type: "ATV",
    title: "ATV Package",
    badge: "Off-Road",
    description: "Create ATV adventure packages with configurable models, flexible rider/passenger/child pricing, pickup schedules, and transfer rules.",
    icon: <Bike className="h-6 w-6" />,
    iconBg: "bg-orange-50",
    iconColor: "text-orange-700",
    borderColor: "border-[#E5EAED]",
    hoverBorderColor: "hover:border-orange-500 hover:ring-1 hover:ring-orange-500",
  },
  {
    type: "BUGGY",
    title: "Buggy Package",
    badge: "600cc Off-Road",
    description: "Create Buggy off-road packages with configurable vehicle capacity, flexible pricing modes, pickup schedules, and transfer zones.",
    icon: <Car className="h-6 w-6" />,
    iconBg: "bg-indigo-50",
    iconColor: "text-indigo-700",
    borderColor: "border-[#E5EAED]",
    hoverBorderColor: "hover:border-indigo-500 hover:ring-1 hover:ring-indigo-500",
  },
  {
    type: "SIREY_ELEPHANTS",
    title: "Sirey Elephants Package",
    badge: "Sanctuary",
    description: "Create ethical elephant sanctuary visits, feeding programs, bathing sessions, and combined nature packages.",
    icon: <HeartHandshake className="h-6 w-6" />,
    iconBg: "bg-amber-50",
    iconColor: "text-amber-700",
    borderColor: "border-[#E5EAED]",
    hoverBorderColor: "hover:border-amber-500 hover:ring-1 hover:ring-amber-500",
  },
  {
    type: "CATAMARAN",
    title: "Catamaran Package",
    badge: "Yacht & Charter",
    description: "Create Catamaran charter & tour packages with programs, destinations, seasonal pricing, capacity tiers, food menus, and onboard services.",
    icon: <Anchor className="h-6 w-6" />,
    iconBg: "bg-cyan-50",
    iconColor: "text-cyan-700",
    borderColor: "border-[#E5EAED]",
    hoverBorderColor: "hover:border-cyan-500 hover:ring-1 hover:ring-cyan-500",
  },
];

export interface TourTypeSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectType: (type: TourCreationType) => void;
}

export function TourTypeSelectorModal({
  isOpen,
  onClose,
  onSelectType,
}: TourTypeSelectorModalProps) {
  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="What would you like to create?"
      description="Choose a tour type to get started."
      size="lg"
    >
      <div className="space-y-4 py-1" data-testid="tour-type-selector-modal">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {TOUR_CREATION_OPTIONS.map((opt) => (
            <button
              key={opt.type}
              type="button"
              onClick={() => onSelectType(opt.type)}
              className={`group flex flex-col justify-between p-4 rounded-2xl border ${opt.borderColor} ${opt.hoverBorderColor} bg-white hover:bg-slate-50/50 transition-all text-left cursor-pointer shadow-2xs relative`}
              data-testid={`tour-type-option-${opt.type.toLowerCase()}`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${opt.iconBg} ${opt.iconColor}`}
                  >
                    {opt.icon}
                  </div>
                  {opt.badge && (
                    <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold bg-slate-100 text-slate-700">
                      {opt.badge}
                    </span>
                  )}
                </div>
                <h3 className="font-semibold text-sm text-[#18282A] group-hover:text-[#176779] transition-colors">
                  {opt.title}
                </h3>
                <p className="text-xs text-[#74818A] mt-1 leading-relaxed">
                  {opt.description}
                </p>
              </div>

              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#176779] mt-4 pt-2 border-t border-slate-100">
                <span>Select & Configure</span>
                <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>
          ))}
        </div>
      </div>
    </Dialog>
  );
}
