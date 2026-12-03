"use client";

import * as React from "react";
import {
  Clock,
  MapPin,
  Users,
  Languages,
  Building2,
  Sparkles,
  Ship,
  Waves,
  HeartHandshake,
  Weight,
} from "lucide-react";
import type { Tour } from "@/features/tours/types/tour";
import { formatPrice } from "@/lib/utils";
import { resolveCanonicalTourType } from "../utils/tour-type-resolver";
import { resolveTourDuration } from "../utils/format-tour-duration";
import { formatDurationFromMinutes } from "../utils/duration-converter";

/**
 * Overview tab: compact tour description, key facts, and highlights.
 * Only renders fields that have actual values — no placeholder cards.
 */
export function OverviewSection({ tour }: { tour: Tour }) {
  const displayDuration = resolveTourDuration(tour) || tour.duration;
  const canonicalType = resolveCanonicalTourType(tour);

  const facts: {
    icon: React.ReactNode;
    label: string;
    value?: string;
  }[] = [
    { icon: <Clock className="h-4 w-4" />, label: "Duration", value: displayDuration },
    {
      icon: <MapPin className="h-4 w-4" />,
      label: "Destination",
      value: tour.destination,
    },
  ];

  if (tour.location?.city) {
    facts.push({
      icon: <MapPin className="h-4 w-4" />,
      label: "City",
      value: tour.location.city,
    });
  }
  if (tour.location?.departurePoint) {
    facts.push({
      icon: <MapPin className="h-4 w-4" />,
      label: "Departure",
      value: tour.location.departurePoint,
    });
  }
  if (tour.groupSize) {
    facts.push({
      icon: <Users className="h-4 w-4" />,
      label: "Group size",
      value: tour.groupSize,
    });
  }
  if (tour.languages && tour.languages.length > 0) {
    facts.push({
      icon: <Languages className="h-4 w-4" />,
      label: "Languages",
      value: tour.languages.join(", "),
    });
  }
  if (tour.providerName) {
    facts.push({
      icon: <Building2 className="h-4 w-4" />,
      label: "Operator",
      value: tour.providerName,
    });
  }

  // Drop any facts that ended up empty.
  const visibleFacts = facts.filter((f) => f.value);

  return (
    <div className="space-y-8">
      {/* Description (supports both rich-text HTML from new Builder and plain text from legacy packages) */}
      {tour.description && (
        <section>
          <h2 className="font-outfit text-lg font-bold text-[#18282A]">
            About this tour
          </h2>
          {/<[a-z][\s\S]*>/i.test(tour.description) ? (
            <div
              data-testid="rich-text-description"
              className="mt-3 text-sm leading-relaxed text-[#5C6C6E] [&_h2]:font-outfit [&_h2]:text-base [&_h2]:font-bold [&_h2]:text-[#18282A] [&_h2]:mt-4 [&_h2]:mb-1.5 [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-[#18282A] [&_h3]:mt-3 [&_h3]:mb-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1 [&_a]:text-[#176779] [&_a]:underline"
              dangerouslySetInnerHTML={{ __html: tour.description }}
            />
          ) : (
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#5C6C6E]">
              {tour.description}
            </p>
          )}
        </section>
      )}

      {/* Key facts */}
      {visibleFacts.length > 0 && (
        <section>
          <h2 className="font-outfit text-lg font-bold text-[#18282A]">
            Tour information
          </h2>
          <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
            {visibleFacts.map((fact, idx) => (
              <div
                key={idx}
                className="tour-detail-row"
              >
                <dt className="flex items-center gap-2 text-xs font-semibold text-[#74818A]">
                  <span className="text-[#8A9A9C]">{fact.icon}</span>
                  {fact.label}
                </dt>
                <dd className="text-sm font-medium text-[#18282A]">
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {/* Highlights */}
      {tour.highlights && tour.highlights.length > 0 && (
        <section>
          <h2 className="flex items-center gap-2 font-outfit text-lg font-bold text-[#18282A]">
            <Sparkles className="h-4 w-4 text-[#176779]" />
            Tour highlights
          </h2>
          <ul className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {tour.highlights.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 text-sm text-[#5C6C6E]"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2B9BA8]" />
                {item}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Package Fleet, Sanctuary Programs & Vehicle Options (ONLY for specialized vehicle/sanctuary tours) */}
      {tour.packages && tour.packages.length > 0 && canonicalType !== "GENERAL" && (() => {
        const meta = tour.metadata as
          | {
              editorType?: string;
              atvPricingConfig?: {
                durationOptions?: Array<{ isActive: boolean }>;
              };
            }
          | undefined;
        const isAtv =
          meta?.editorType === "ATV" ||
          Boolean(meta?.atvPricingConfig?.durationOptions?.some((o) => o.isActive));
        if (isAtv) {
          return null;
        }
        const isJetski = canonicalType === "JETSKI";
        const isElephant = canonicalType === "SANCTUARY";

        return (
          <section data-testid="speedboat-fleet-section">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-outfit text-lg font-bold text-[#18282A]">
                {isElephant ? (
                  <HeartHandshake className="h-4 w-4 text-[#176779]" />
                ) : isJetski ? (
                  <Waves className="h-4 w-4 text-[#176779]" />
                ) : (
                  <Ship className="h-4 w-4 text-[#176779]" />
                )}
                {isElephant
                  ? "Sanctuary Programs & Experiences"
                  : isJetski
                  ? "Jet Ski Models & Safari Packages"
                  : "Speedboat Fleet & Charter Packages"}
              </h2>
              <span className="text-xs font-semibold text-[#176779] bg-[#E8F8F5] px-2.5 py-1 rounded-full">
                {isElephant ? "Per Person Rate" : isJetski ? "Per Jet Ski Rate" : "Private Charter"}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-[#74818A]">
              {isElephant
                ? "Ethical non-riding sanctuary programs. Select between feeding care or the complete beach bathing experience."
                : isJetski
                ? "Pricing is charged per jet ski vehicle (1 or 2 riders per ski). Select the model and engine power that suits your adventure."
                : "Pricing is charged per boat charter package (not per person). Choose the speedboat size and duration that suits your group."}
            </p>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {tour.packages.map((pkg) => {
                const formattedPrice = (() => {
                  try {
                    return formatPrice(pkg.sellingPrice, pkg.currency || tour.price.currency || "THB");
                  } catch {
                    return `${pkg.currency || "THB"} ${pkg.sellingPrice.toLocaleString()}`;
                  }
                })();

                return (
                  <div
                    key={pkg.id}
                    className="rounded-2xl border border-[#E5EAED] bg-white p-4.5 shadow-2xs hover:shadow-xs transition-shadow flex flex-col justify-between"
                    data-testid={`fleet-package-${pkg.id}`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-outfit text-sm font-bold text-[#18282A]">
                          {pkg.name}
                        </h3>
                        {pkg.boatSize && (
                          <span className="shrink-0 text-[10px] font-bold text-[#176779] bg-[#EBF7F5] px-2 py-0.5 rounded-md border border-[#CDEAE5]">
                            {pkg.boatSize}
                          </span>
                        )}
                      </div>

                      {pkg.description && (
                        <p className="mt-1.5 text-xs text-[#74818A] line-clamp-2">
                          {pkg.description}
                        </p>
                      )}

                      <div className="mt-3 space-y-1.5 border-t border-[#EEF2F3] pt-2.5 text-xs text-[#5C6C6E]">
                        {!isJetski && (
                          <div className="flex items-center justify-between">
                            <span className="text-[#74818A] flex items-center gap-1.5">
                              <Clock className="h-3 w-3 text-[#176779]" /> Duration:
                            </span>
                            <span className="font-semibold text-[#18282A]">
                              {formatDurationFromMinutes(pkg.durationMinutes)}
                            </span>
                          </div>
                        )}
                        <div className="flex items-center justify-between">
                          <span className="text-[#74818A] flex items-center gap-1.5">
                            <Users className="h-3 w-3 text-[#176779]" /> {isJetski ? "Passenger Capacity:" : "Capacity:"}
                          </span>
                          <span className="font-semibold text-[#18282A]">
                            {pkg.maxCapacity} {isElephant ? "Guests" : isJetski ? (pkg.maxCapacity > 1 ? "Riders" : "Rider") : "Passengers"}
                          </span>
                        </div>
                        {isJetski && pkg.maxWeightKg != null && pkg.maxWeightKg > 0 && (
                          <div
                            className="flex items-center justify-between"
                            data-testid={`fleet-package-weight-${pkg.id}`}
                          >
                            <span className="text-[#74818A] flex items-center gap-1.5">
                              <Weight className="h-3 w-3 text-[#176779]" /> Maximum Weight:
                            </span>
                            <span className="font-semibold text-[#18282A]">
                              {pkg.maxWeightKg} kg
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#EEF2F3] flex items-baseline justify-between">
                      <span className="text-[11px] text-[#74818A]">
                        {isElephant ? "Adult Rate:" : isJetski ? "Per Jet Ski:" : "Total Charter:"}
                      </span>
                      <span className="font-outfit text-base font-bold text-[#176779]">
                        {formattedPrice}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })()}
    </div>
  );
}
