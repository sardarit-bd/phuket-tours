"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  ArrowLeft,
  Compass,
  Ship,
  Waves,
  HeartHandshake,
  ArrowRight,
  Sparkles,
  Layers,
  ChevronRight,
  Bike,
  Car,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export interface TourTypeCardItem {
  id: "standard" | "aquathrill" | "jetski" | "atv" | "buggy" | "sirey-elephants";
  title: string;
  badge: string;
  badgeBg: string;
  badgeColor: string;
  description: string;
  route: string;
  highlights: string[];
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
  borderHover: string;
  accentBg: string;
}

export const TOUR_TYPE_CARDS: TourTypeCardItem[] = [
  {
    id: "standard",
    title: "Tour Package",
    badge: "Standard Day Tour",
    badgeBg: "bg-emerald-50",
    badgeColor: "text-emerald-700",
    description:
      "Create standard island hopping, cultural heritage, and sightseeing tours with per-person adult, child, and infant pricing.",
    route: "/dashboard/admin/tours/create-standard",
    highlights: [
      "Per-person tiered pricing (Adult/Child/Infant)",
      "Daily & weekly departure schedules",
      "Full itinerary milestones & stops",
      "Comprehensive photo gallery & inclusions",
    ],
    icon: <Compass className="h-6 w-6" />,
    iconBg: "bg-emerald-50",
    iconColor: "text-emerald-700",
    borderHover: "hover:border-emerald-500 hover:ring-2 hover:ring-emerald-500/20",
    accentBg: "group-hover:bg-emerald-500",
  },
  {
    id: "aquathrill",
    title: "AquaThrill",
    badge: "Speedboat Charter",
    badgeBg: "bg-[#E8F8F5]",
    badgeColor: "text-[#176779]",
    description:
      "Self-drive and captained speedboat charter adventures with 12/14/17 Ft boat sizes, morning/afternoon departure sessions, and pickup zones.",
    route: "/dashboard/admin/tours/create-aquathrill",
    highlights: [
      "Speedboat size hull options (12 Ft, 14 Ft, 17 Ft)",
      "Morning (08:30) & Afternoon (12:30) pier sessions",
      "12 Phuket pickup zones with per-person/van rates",
      "Optional private transfer add-on (+THB 1,600)",
    ],
    icon: <Ship className="h-6 w-6" />,
    iconBg: "bg-[#E8F8F5]",
    iconColor: "text-[#176779]",
    borderHover: "hover:border-[#176779] hover:ring-2 hover:ring-[#176779]/20",
    accentBg: "group-hover:bg-[#176779]",
  },
  {
    id: "jetski",
    title: "Jetski Package",
    badge: "Watersport Safari",
    badgeBg: "bg-sky-50",
    badgeColor: "text-sky-700",
    description:
      "Guided jet ski safari tours, coastal cruising packages, and high-speed watersport adventures with vehicle-based per-jetski rates.",
    route: "/dashboard/admin/tours/create-jetski",
    highlights: [
      "Vehicle-based jetski packages (1 or 2 riders per ski)",
      "Sea safari courses & island hopping routes",
      "Safety equipment, marshal boat escort & fuel included",
      "Time-slot departures with weather safety protocols",
    ],
    icon: <Waves className="h-6 w-6" />,
    iconBg: "bg-sky-50",
    iconColor: "text-sky-700",
    borderHover: "hover:border-sky-500 hover:ring-2 hover:ring-sky-500/20",
    accentBg: "group-hover:bg-sky-500",
  },
  {
    id: "atv",
    title: "ATV Package",
    badge: "Off-Road Adventure",
    badgeBg: "bg-orange-50",
    badgeColor: "text-orange-700",
    description:
      "Guided ATV jungle & viewpoint tours with configurable vehicle models, rider/passenger/child pricing, pickup schedules, and transfer zones.",
    route: "/dashboard/admin/tours/create-atv",
    highlights: [
      "Configurable ATV models & independent vehicle quantity",
      "Flexible pricing (per vehicle, rider, passenger & child)",
      "Zone-based pickup schedules & transfer surcharges",
      "Collect Online or Payable-on-the-Day transfer options",
    ],
    icon: <Bike className="h-6 w-6" />,
    iconBg: "bg-orange-50",
    iconColor: "text-orange-700",
    borderHover: "hover:border-orange-500 hover:ring-2 hover:ring-orange-500/20",
    accentBg: "group-hover:bg-orange-500",
  },
  {
    id: "buggy",
    title: "Buggy Package",
    badge: "600cc Off-Road",
    badgeBg: "bg-indigo-50",
    badgeColor: "text-indigo-700",
    description:
      "Off-road 600cc Buggy adventures with independent buggy quantity, configurable passenger/child pricing, pickup zones, and transfer policies.",
    route: "/dashboard/admin/tours/create-buggy",
    highlights: [
      "Configurable Buggy models & passenger capacity",
      "Flexible pricing modes (per vehicle, adult/child, role-based)",
      "Custom pickup schedules & minimum passenger transfer rules",
      "Collect Online or Payable-on-the-Day transfer options",
    ],
    icon: <Car className="h-6 w-6" />,
    iconBg: "bg-indigo-50",
    iconColor: "text-indigo-700",
    borderHover: "hover:border-indigo-500 hover:ring-2 hover:ring-indigo-500/20",
    accentBg: "group-hover:bg-indigo-500",
  },
  {
    id: "sirey-elephants",
    title: "Sirey Elephants Package",
    badge: "Ethical Sanctuary",
    badgeBg: "bg-amber-50",
    badgeColor: "text-amber-700",
    description:
      "Ethical elephant care experiences, feeding sessions, mud spa & bathing programs, and nature walk packages on Sirey Island.",
    route: "/dashboard/admin/tours/create-sirey-elephants",
    highlights: [
      "Hands-on ethical care (Feeding, bathing, herbal balls)",
      "Morning & afternoon sanctuary visitor sessions",
      "Adult & child rates with roundtrip hotel transfer",
      "Sanctuary conservation & educational programs",
    ],
    icon: <HeartHandshake className="h-6 w-6" />,
    iconBg: "bg-amber-50",
    iconColor: "text-amber-700",
    borderHover: "hover:border-amber-500 hover:ring-2 hover:ring-amber-500/20",
    accentBg: "group-hover:bg-amber-500",
  },
];

export function SelectTourTypeView() {
  const router = useRouter();
  const pathname = usePathname() || "";
  const isStaff = pathname.startsWith("/dashboard/staff");
  const toursHome = isStaff ? "/dashboard/staff/tours" : "/dashboard/admin/tours";
  const getCardRoute = (route: string) => isStaff ? route.replace("/dashboard/admin/tours", "/dashboard/staff/tours") : route;

  return (
    <div
      className="min-h-screen bg-[#F8FAFB] py-6 px-3 sm:px-6 lg:px-8"
      data-testid="select-tour-type-page"
    >
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Breadcrumb Navigation */}
        <div className="flex items-center justify-between">
          <Link
            href={toursHome}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#74818A] hover:text-[#176779] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Tours Management</span>
          </Link>

          <span className="rounded-full bg-slate-100 text-[#74818A] px-3 py-1 text-xs font-medium flex items-center gap-1.5">
            <Layers className="h-3 w-3" />
            <span>Tour Creator Portal</span>
          </span>
        </div>

        {/* Page Header */}
        <div className="border-b border-[#E5EAED] pb-6">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#176779]">
              Tour Creation Workflow
            </span>
          </div>
          <h1 className="font-outfit text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#18282A]">
            Select Tour Type
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#74818A] max-w-2xl">
            Choose a tour category to get started. Each tour type opens its dedicated creation wizard with tailored pricing models, booking rules, and schedules.
          </p>
        </div>

        {/* 4 Selectable Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {TOUR_TYPE_CARDS.map((card) => (
            <div
              key={card.id}
              onClick={() => router.push(getCardRoute(card.route))}
              data-testid={`select-tour-type-${card.id}`}
              className={`group flex flex-col justify-between rounded-2xl border border-[#E5EAED] ${card.borderHover} bg-white p-6 sm:p-7 shadow-xs hover:shadow-md transition-all cursor-pointer relative overflow-hidden`}
            >
              <div className="space-y-4">
                {/* Header: Icon & Badge */}
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl ${card.iconBg} ${card.iconColor} transition-transform group-hover:scale-105`}
                  >
                    {card.icon}
                  </div>
                  <span
                    className={`rounded-full ${card.badgeBg} ${card.badgeColor} px-3 py-1 text-xs font-bold`}
                  >
                    {card.badge}
                  </span>
                </div>

                {/* Title & Description */}
                <div>
                  <h3 className="font-outfit text-xl font-bold text-[#18282A] group-hover:text-[#176779] transition-colors flex items-center gap-1.5">
                    {card.title}
                    <ChevronRight className="h-4 w-4 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-[#176779]" />
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-[#74818A] leading-relaxed">
                    {card.description}
                  </p>
                </div>

                {/* Feature Highlights */}
                <div className="pt-2 border-t border-[#EEF2F4] space-y-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#74818A] block mb-2">
                    Package Features:
                  </span>
                  {card.highlights.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs text-[#263238]">
                      <div className="h-1.5 w-1.5 rounded-full bg-[#176779]" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Button */}
              <div className="mt-6 pt-4 border-t border-[#EEF2F4] flex items-center justify-between">
                <span className="text-xs font-semibold text-[#176779] group-hover:underline flex items-center gap-1">
                  Configure this package
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>

                <Button
                  type="button"
                  size="sm"
                  className="bg-[#176779] hover:bg-[#125261] text-white text-xs font-semibold h-8 px-3.5 rounded-xl transition-all shadow-xs"
                >
                  Select &amp; Configure
                </Button>
              </div>
            </div>
          ))}
        </div>

        {/* Informative Guidance Footer */}
        <div className="rounded-2xl border border-[#E5EAED] bg-[#F1F6F7]/60 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-[#74818A]">
          <div>
            <span className="font-bold text-[#18282A] block text-sm">Need help choosing?</span>
            <span>You can configure all boat sizes, pricing tiers, schedules, and pickups directly within each wizard.</span>
          </div>
          <Link
            href={toursHome}
            className="text-[#176779] font-bold hover:underline shrink-0"
          >
            Cancel &amp; Return to Tours
          </Link>
        </div>
      </div>
    </div>
  );
}
