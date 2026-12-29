"use client";

import * as React from "react";
import { RichTextContent } from "@/components/RichTextContent";
import {
  Calendar,
  Clock,
  DollarSign,
  MapPin,
  User,
  Users,
  Languages,
  CheckCircle2,
  XCircle,
  Sparkles,
  Compass,
  ImageIcon,
  Edit,
  MessageCircle,
  Link2,
  Check,
} from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { TourStatusBadge } from "./tour-status-badge";
import { formatDate } from "../../utils/format";
import { formatDurationFromMinutes } from "@/features/tours/utils/duration-converter";
import { useGetAdminServiceByIdQuery } from "../../api/admin-api";
import {
  buildTourUrl,
  buildTourShareMessage,
  buildWhatsAppShareUrl,
} from "@/lib/share/whatsapp";
import type {
  AdminServiceRecord,
  TourMetadata,
  TourItineraryItem,
  TourPricingTier,
} from "../../types/admin";

export interface TourDetailsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  tour: AdminServiceRecord | null;
  onEdit?: (tour: AdminServiceRecord) => void;
}

export function TourDetailsDialog({
  isOpen,
  onClose,
  tour,
  onEdit,
}: TourDetailsDialogProps) {
  const tourId = tour?.id || "";
  const [copiedLink, setCopiedLink] = React.useState(false);
  // Query full detail record from server when dialog is open
  const { data: detailResponse } = useGetAdminServiceByIdQuery(tourId, {
    skip: !isOpen || !tourId,
  });

  if (!tour) return null;

  // Strict package isolation: ignore stale detail response from a previously opened package
  const detail = detailResponse?.data?.id === tour.id ? detailResponse.data : undefined;
  const currentRecord = detail || tour;
  const isPublished = currentRecord.status === "PUBLISHED";
  const publicTourUrl = buildTourUrl(currentRecord.id);
  const whatsappShareUrl = buildWhatsAppShareUrl(
    buildTourShareMessage(currentRecord.name),
    publicTourUrl
  );

  const handleCopyPublicLink = async () => {
    if (!isPublished) return;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(publicTourUrl);
      }
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };
  const metadata = (currentRecord.metadata || {}) as TourMetadata & {
    editorType?: string;
    atvPricingConfig?: {
      atvCharterPrice?: number;
      adultPrice?: number;
      childPrice?: number;
    };
    buggyPricingConfig?: {
      riderPrice?: number;
      adultPassengerPrice?: number;
      childPassengerPrice?: number;
    };
  };
  const editorType = String(metadata.editorType || "").toUpperCase();
  const isAtv = editorType === "ATV";
  const isBuggy = editorType === "BUGGY";
  const isJetski = editorType === "JETSKI";
  const servicePackages = (
    (detail as { packages?: Array<{ id?: string; name: string; boatSize?: string | null; durationMinutes?: number; maxCapacity?: number; sellingPrice: number; netPrice?: number | null; currency?: string; isActive?: boolean }> } | undefined)?.packages ?? []
  ).filter((p) => p.isActive !== false);
  const pricingNetPrice = (currentRecord.pricingSummary as { netPrice?: number | null } | null | undefined)?.netPrice ?? null;
  const rawPricingNetPriceChild = (currentRecord.pricingSummary as { netPriceChild?: number | null } | null | undefined)?.netPriceChild ?? null;
  const hasStandardChildSellingPrice =
    Number((metadata as { tourPackagePricing?: { childPrice?: number } }).tourPackagePricing?.childPrice ?? 0) > 0 ||
    (Array.isArray(metadata.pricingTiers) &&
      metadata.pricingTiers.some(
        (t: { tierName?: string; price?: number }) =>
          /child/i.test(String(t?.tierName || "")) && Number(t?.price ?? 0) > 0
      ));
  const pricingNetPriceChild = hasStandardChildSellingPrice ? rawPricingNetPriceChild : null;
  const packagesWithNetCost = servicePackages.filter(
    (p) =>
      (p.netPrice != null && Number.isFinite(Number(p.netPrice))) ||
      ((p as { netPriceChild?: number | null }).netPriceChild != null &&
        Number.isFinite(Number((p as { netPriceChild?: number | null }).netPriceChild)))
  );
  const catamaranPrograms = Array.isArray((metadata as { catamaranConfig?: { programs?: unknown[] } }).catamaranConfig?.programs)
    ? ((metadata as { catamaranConfig?: { programs?: Array<{ id?: string; name: string; recommendedSellingPrice?: number | null; netSellingPrice?: number | null; additionalGuestPrice?: number | null; additionalGuestNetPrice?: number | null }> } }).catamaranConfig?.programs ?? []).filter(
        (p) => p.netSellingPrice != null || p.additionalGuestNetPrice != null
      )
    : [];
  const sireyPrograms = Array.isArray((metadata as { sireyElephantsConfig?: { programs?: unknown[] } }).sireyElephantsConfig?.programs)
    ? ((metadata as { sireyElephantsConfig?: { programs?: Array<{ id?: string; name: string; adultPrice?: number; childPrice?: number; adultSellingPrice?: number; childSellingPrice?: number; netPriceAdult?: number | null; netPriceChild?: number | null; adultNetPrice?: number | null; childNetPrice?: number | null }> } }).sireyElephantsConfig?.programs ?? []).filter(
        (p) =>
          p.netPriceAdult != null ||
          p.netPriceChild != null ||
          p.adultNetPrice != null ||
          p.childNetPrice != null
      )
    : [];
  const atvPricing = metadata.atvPricingConfig;
  const buggyPricing = metadata.buggyPricingConfig;

  // Attributes
  const destination =
    metadata.destination ||
    metadata.location?.city ||
    (tour.metadata?.destination as string) ||
    "Phuket & Andaman Sea";

  const duration = metadata.duration || (tour.metadata?.duration as string) || null;
  const tourType = metadata.tourType || (tour.metadata?.tourType as string) || "Island Tours";
  const groupSize = metadata.groupSize || (tour.metadata?.groupSize as string) || "Standard Group";
  const languages = metadata.languages || (tour.metadata?.languages as string[]) || ["English", "Thai"];
  const providerName = currentRecord.providerName || "Unassigned Provider";

  const coverImage = metadata.featuredImage || currentRecord.pricingSummary ? (metadata.images?.[0] || detail?.media?.[0]?.secureUrl) : undefined;
  const galleryImages = metadata.images || (detail?.media?.map((m) => m.secureUrl) || []);

  const pricingTiers: TourPricingTier[] = metadata.pricingTiers || [];
  const itinerary: TourItineraryItem[] = metadata.itinerary || [];
  const highlights: string[] = metadata.highlights || [];
  const included: string[] = metadata.included || [];
  const excluded: string[] = metadata.excluded || [];
  const scheduleDetails = metadata.scheduleDetails;

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={currentRecord.name}
      description={`Tour ID: ${currentRecord.id}`}
      size="xl"
    >
      <div className="space-y-6 text-[#18282A] max-h-[75vh] overflow-y-auto pr-1">
        {/* Cover Photo Banner (if available) */}
        {coverImage && (
          <div className="relative aspect-video max-h-64 w-full rounded-2xl overflow-hidden border border-[#E5EAED] shadow-xs">
            <img
              src={coverImage}
              alt={currentRecord.name}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
            <div className="absolute top-3 left-3">
              <TourStatusBadge status={currentRecord.status} />
            </div>
            {metadata.badge && (
              <div className="absolute top-3 right-3 rounded-md bg-[#176779] px-2 py-0.5 text-xs font-bold text-white shadow-xs">
                ★ {metadata.badge}
              </div>
            )}
            <div className="absolute bottom-3 left-4 right-4 text-white">
              <h3 className="text-base sm:text-lg font-bold drop-shadow-sm">
                {currentRecord.name}
              </h3>
              {metadata.subtitle && (
                <p className="text-xs text-white/90 drop-shadow-xs mt-0.5 line-clamp-1">
                  {metadata.subtitle}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Status & Timing Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5EAED] bg-[#F8FAFB] p-4 text-xs text-[#74818A]">
          <div className="flex items-center gap-3">
            {!coverImage && <TourStatusBadge status={currentRecord.status} />}
            <span className="font-semibold text-[#18282A]">Type: {currentRecord.type}</span>
            {metadata.slug && (
              <span className="font-mono text-[#74818A] bg-white px-2 py-0.5 rounded border border-[#E5EAED]">
                /tours/{metadata.slug}
              </span>
            )}
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              <span>Updated: {formatDate(currentRecord.updatedAt)}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              <span>Created: {formatDate(currentRecord.createdAt)}</span>
            </div>
          </div>
        </div>

        {/* Description */}
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#74818A]">
            Tour Description
          </h4>
          <RichTextContent
            content={currentRecord.description}
            data-testid="tour-details-html-description"
            className="mt-2"
            emptyFallback={
              <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#74818A]">
                No description provided for this tour package.
              </p>
            }
          />
        </div>

        {/* Key Attributes Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {/* Destination */}
          <div className="rounded-xl border border-[#E5EAED] p-3 bg-white">
            <div className="flex items-center gap-2 text-xs text-[#74818A]">
              <MapPin className="h-3.5 w-3.5 text-[#176779]" />
              <span>Destination ({tourType})</span>
            </div>
            <div className="mt-1 text-xs sm:text-sm font-bold text-[#18282A]">
              {destination}
            </div>
          </div>

          {/* Duration */}
          <div className="rounded-xl border border-[#E5EAED] p-3 bg-white">
            <div className="flex items-center gap-2 text-xs text-[#74818A]">
              <Clock className="h-3.5 w-3.5 text-[#176779]" />
              <span>Duration</span>
            </div>
            <div className="mt-1 text-xs sm:text-sm font-bold text-[#18282A]">
              {duration || "Full Day"}
            </div>
          </div>

          {/* Group Size */}
          <div className="rounded-xl border border-[#E5EAED] p-3 bg-white">
            <div className="flex items-center gap-2 text-xs text-[#74818A]">
              <Users className="h-3.5 w-3.5 text-[#176779]" />
              <span>Group Size</span>
            </div>
            <div className="mt-1 text-xs sm:text-sm font-bold text-[#18282A]">
              {groupSize}
            </div>
          </div>

          {/* Provider */}
          <div className="rounded-xl border border-[#E5EAED] p-3 bg-white">
            <div className="flex items-center gap-2 text-xs text-[#74818A]">
              <User className="h-3.5 w-3.5 text-[#176779]" />
              <span>Operator</span>
            </div>
            <div className="mt-1 text-xs sm:text-sm font-bold text-[#18282A] truncate">
              {providerName}
            </div>
          </div>
        </div>

        {/* Admin Internal Net Cost & Gross Margin Summary */}
        {(packagesWithNetCost.length > 0 ||
          pricingNetPrice !== null ||
          pricingNetPriceChild !== null ||
          catamaranPrograms.length > 0 ||
          sireyPrograms.length > 0) && (
          <div
            data-testid="tour-details-net-cost-summary"
            className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-900">
                Internal Net Cost &amp; Margin (Admin Only)
              </span>
            </div>
            {catamaranPrograms.length > 0 ? (
              <div className="divide-y divide-amber-200/70">
                {catamaranPrograms.map((prog, idx) => {
                  const curr = currentRecord.pricingSummary?.currency || "THB";
                  const sell = prog.recommendedSellingPrice != null ? Number(prog.recommendedSellingPrice) : null;
                  const net = prog.netSellingPrice != null ? Number(prog.netSellingPrice) : null;
                  const margin = sell != null && net != null ? Math.round((sell - net) * 100) / 100 : null;
                  return (
                    <div key={prog.id || idx} className="flex flex-wrap items-center justify-between gap-2 py-1.5 text-xs">
                      <span className="font-semibold text-[#18282A]">{prog.name}</span>
                      <div className="flex flex-wrap items-center gap-3 text-right">
                        {sell != null && (
                          <span className="text-[#556972]">
                            Selling: <strong className="text-[#18282A]">{curr} {sell.toLocaleString()}</strong>
                          </span>
                        )}
                        {net != null && (
                          <span className="text-amber-900">
                            Net Cost: <strong>{curr} {net.toLocaleString()}</strong>
                          </span>
                        )}
                        {prog.additionalGuestNetPrice != null && (
                          <span className="text-amber-900">
                            Extra Guest Net: <strong>{curr} {Number(prog.additionalGuestNetPrice).toLocaleString()}</strong>
                          </span>
                        )}
                        {margin != null && (
                          <span className="text-emerald-700 font-semibold">
                            Gross Profit: {curr} {margin.toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : sireyPrograms.length > 0 ? (
              <div className="divide-y divide-amber-200/70">
                {sireyPrograms.map((prog, idx) => {
                  const curr = currentRecord.pricingSummary?.currency || "THB";
                  const adultNet = prog.netPriceAdult ?? prog.adultNetPrice ?? null;
                  const childNet = prog.netPriceChild ?? prog.childNetPrice ?? null;
                  const adultSell = prog.adultPrice ?? prog.adultSellingPrice ?? null;
                  const childSell = prog.childPrice ?? prog.childSellingPrice ?? null;
                  const adultMargin =
                    adultSell != null && adultNet != null
                      ? Math.round((Number(adultSell) - Number(adultNet)) * 100) / 100
                      : null;
                  const childMargin =
                    childSell != null && childNet != null
                      ? Math.round((Number(childSell) - Number(childNet)) * 100) / 100
                      : null;
                  return (
                    <div key={prog.id || idx} className="flex flex-wrap items-center justify-between gap-2 py-1.5 text-xs">
                      <span className="font-semibold text-[#18282A]">{prog.name}</span>
                      <div className="flex flex-wrap items-center gap-3 text-right">
                        {adultNet != null && (
                          <span className="text-amber-900">
                            Adult Net: <strong>{curr} {Number(adultNet).toLocaleString()}</strong>
                          </span>
                        )}
                        {childNet != null && (
                          <span className="text-amber-900">
                            Child Net: <strong>{curr} {Number(childNet).toLocaleString()}</strong>
                          </span>
                        )}
                        {adultMargin != null && (
                          <span className="text-emerald-700 font-semibold">
                            Adult Profit: {curr} {adultMargin.toLocaleString()}
                          </span>
                        )}
                        {childMargin != null && (
                          <span className="text-emerald-700 font-semibold">
                            Child Profit: {curr} {childMargin.toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : packagesWithNetCost.length > 0 ? (
              <div className="divide-y divide-amber-200/70">
                {packagesWithNetCost.map((pkg, idx) => {
                  const sell = Number(pkg.sellingPrice);
                  const net = pkg.netPrice != null ? Number(pkg.netPrice) : null;
                  const netChild = (pkg as { netPriceChild?: number | null }).netPriceChild ?? null;
                  const margin = net != null ? Math.round((sell - net) * 100) / 100 : null;
                  const curr = pkg.currency || currentRecord.pricingSummary?.currency || "THB";
                  return (
                    <div
                      key={pkg.id || idx}
                      className="flex flex-wrap items-center justify-between gap-2 py-1.5 text-xs"
                    >
                      <span className="font-semibold text-[#18282A]">{pkg.name}</span>
                      <div className="flex flex-wrap items-center gap-3 text-right">
                        <span className="text-[#556972]">
                          Selling: <strong className="text-[#18282A]">{curr} {sell.toLocaleString()}</strong>
                        </span>
                        {net != null && (
                          <span className="text-amber-900">
                            Adult Net: <strong>{curr} {net.toLocaleString()}</strong>
                          </span>
                        )}
                        {netChild != null && (
                          <span className="text-amber-900">
                            Child Net: <strong>{curr} {Number(netChild).toLocaleString()}</strong>
                          </span>
                        )}
                        {margin != null && (
                          <span className="text-emerald-700 font-semibold">
                            Gross Profit: {curr} {margin.toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              (pricingNetPrice !== null || pricingNetPriceChild !== null) && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#18282A]">Standard Per-Person Rate</span>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-[#556972]">
                      Adult Selling:{" "}
                      <strong className="text-[#18282A]">
                        {currentRecord.pricingSummary?.currency || "THB"}{" "}
                        {Number(currentRecord.pricingSummary?.basePrice ?? 0).toLocaleString()}
                      </strong>
                    </span>
                    {pricingNetPrice !== null && (
                      <span className="text-amber-900">
                        Adult Net:{" "}
                        <strong>
                          {currentRecord.pricingSummary?.currency || "THB"}{" "}
                          {Number(pricingNetPrice).toLocaleString()}
                        </strong>
                      </span>
                    )}
                    {pricingNetPriceChild !== null && (
                      <span className="text-amber-900">
                        Child Net:{" "}
                        <strong>
                          {currentRecord.pricingSummary?.currency || "THB"}{" "}
                          {Number(pricingNetPriceChild).toLocaleString()}
                        </strong>
                      </span>
                    )}
                    {pricingNetPrice !== null && currentRecord.pricingSummary?.basePrice != null && (
                      <span className="text-emerald-700 font-semibold">
                        Adult Profit:{" "}
                        {currentRecord.pricingSummary?.currency || "THB"}{" "}
                        {(
                          Math.round(
                            (Number(currentRecord.pricingSummary.basePrice) -
                              Number(pricingNetPrice)) *
                              100
                          ) / 100
                        ).toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>
              )
            )}
          </div>
        )}

        {/* Guided Languages */}
        {languages.length > 0 && (
          <div className="flex items-center gap-2 text-xs">
            <Languages className="h-4 w-4 text-[#176779] shrink-0" />
            <span className="font-semibold text-[#74818A]">Supported Languages:</span>
            <div className="flex flex-wrap gap-1.5">
              {languages.map((l) => (
                <span
                  key={l}
                  className="rounded-full bg-[#E8F8F5] border border-[#A3E5D9] px-2.5 py-0.5 text-[11px] font-semibold text-[#176779]"
                >
                  {l}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Gallery Image Strip (if photos exist) */}
        {galleryImages.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#74818A]">
              <ImageIcon className="h-4 w-4 text-[#176779]" />
              <span>High-Resolution Gallery ({galleryImages.length} Photos)</span>
            </div>
            <div className="flex gap-2.5 overflow-x-auto pb-2 no-scrollbar">
              {galleryImages.map((img, i) => (
                <div
                  key={i}
                  className="relative h-24 w-24 shrink-0 rounded-xl overflow-hidden border border-[#E5EAED] shadow-2xs hover:border-[#176779] transition-all"
                >
                  <img
                    src={img}
                    alt={`Gallery ${i + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute bottom-1 right-1 rounded bg-black/60 px-1 text-[9px] font-bold text-white">
                    #{i + 1}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Highlights */}
        {highlights.length > 0 && (
          <div className="rounded-xl border border-[#E5EAED] bg-[#F8FAFB] p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#176779]">
              <Sparkles className="h-4 w-4 text-[#176779]" />
              <span>Tour Highlights</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#18282A]">
              {highlights.map((h, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <span className="text-[#176779] font-bold mt-0.5">★</span>
                  <span>{h}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Inclusions & Exclusions */}
        {(included.length > 0 || excluded.length > 0) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {included.length > 0 && (
              <div className="rounded-xl border border-[#E5EAED] p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0E7A67]">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Included Services</span>
                </div>
                <ul className="space-y-1.5 text-xs text-[#18282A]">
                  {included.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-[#0E7A67] font-bold">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {excluded.length > 0 && (
              <div className="rounded-xl border border-[#E5EAED] p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C0392B]">
                  <XCircle className="h-4 w-4" />
                  <span>Excluded Items</span>
                </div>
                <ul className="space-y-1.5 text-xs text-[#18282A]">
                  {excluded.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-[#C0392B] font-bold">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Pricing & Packages */}
        {(() => {
          const hasAtvPricing =
            isAtv &&
            Boolean(
              atvPricing &&
                ((atvPricing.atvCharterPrice ?? 0) > 0 ||
                  (atvPricing.adultPrice ?? 0) > 0 ||
                  (atvPricing.childPrice ?? 0) > 0)
            );
          const hasBuggyPricing =
            isBuggy &&
            Boolean(
              buggyPricing &&
                ((buggyPricing.riderPrice ?? 0) > 0 ||
                  (buggyPricing.adultPassengerPrice ?? 0) > 0 ||
                  (buggyPricing.childPassengerPrice ?? 0) > 0)
            );
          const hasAnyPricing =
            Boolean(currentRecord.pricingSummary) ||
            pricingTiers.length > 0 ||
            servicePackages.length > 0 ||
            hasAtvPricing ||
            hasBuggyPricing;

          if (!hasAnyPricing) return null;

          const currency =
            currentRecord.pricingSummary?.currency ||
            servicePackages[0]?.currency ||
            "THB";

          return (
            <div className="rounded-xl border border-[#E5EAED] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#176779]">
                  <DollarSign className="h-4 w-4 text-[#176779]" />
                  <span>
                    {isAtv
                      ? "ATV Pricing & Configuration Options"
                      : isBuggy
                        ? "Buggy Pricing & Configuration Options"
                        : isJetski
                          ? "Jet Ski Pricing & Model Options"
                          : "Pricing & Package Variations"}
                  </span>
                </div>
                {currentRecord.pricingSummary && currentRecord.pricingSummary.basePrice > 0 && (
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-bold text-[#18282A]">
                      {currentRecord.pricingSummary.currency}{" "}
                      {currentRecord.pricingSummary.basePrice.toLocaleString()}
                    </span>
                    {currentRecord.pricingSummary.discountedPrice != null && (
                      <span className="text-xs font-semibold text-[#0E7A67] bg-[#E8F8F5] px-2 py-0.5 rounded">
                        Promo: {currentRecord.pricingSummary.currency}{" "}
                        {currentRecord.pricingSummary.discountedPrice.toLocaleString()}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {hasAtvPricing && atvPricing && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1" data-testid="atv-pricing-details">
                  <div className="rounded-lg border border-[#E5EAED] bg-[#F8FAFB] p-2.5 text-xs">
                    <span className="text-[11px] text-[#74818A] block">ATV Charter Price</span>
                    <span className="font-bold text-[#176779]">
                      {currency} {Number(atvPricing.atvCharterPrice ?? 0).toLocaleString()} / ATV
                    </span>
                  </div>
                  <div className="rounded-lg border border-[#E5EAED] bg-[#F8FAFB] p-2.5 text-xs">
                    <span className="text-[11px] text-[#74818A] block">Adult Price</span>
                    <span className="font-bold text-[#176779]">
                      {currency} {Number(atvPricing.adultPrice ?? 0).toLocaleString()} / Person
                    </span>
                  </div>
                  <div className="rounded-lg border border-[#E5EAED] bg-[#F8FAFB] p-2.5 text-xs">
                    <span className="text-[11px] text-[#74818A] block">Child Price</span>
                    <span className="font-bold text-[#176779]">
                      {currency} {Number(atvPricing.childPrice ?? 0).toLocaleString()} / Person
                    </span>
                  </div>
                </div>
              )}

              {hasBuggyPricing && buggyPricing && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1" data-testid="buggy-pricing-details">
                  <div className="rounded-lg border border-[#E5EAED] bg-[#F8FAFB] p-2.5 text-xs">
                    <span className="text-[11px] text-[#74818A] block">Rider Price</span>
                    <span className="font-bold text-[#176779]">
                      {currency} {Number(buggyPricing.riderPrice ?? 0).toLocaleString()} / Rider
                    </span>
                  </div>
                  <div className="rounded-lg border border-[#E5EAED] bg-[#F8FAFB] p-2.5 text-xs">
                    <span className="text-[11px] text-[#74818A] block">Adult Passenger Price</span>
                    <span className="font-bold text-[#176779]">
                      {currency} {Number(buggyPricing.adultPassengerPrice ?? 0).toLocaleString()} / Adult
                    </span>
                  </div>
                  <div className="rounded-lg border border-[#E5EAED] bg-[#F8FAFB] p-2.5 text-xs">
                    <span className="text-[11px] text-[#74818A] block">Child Passenger Price</span>
                    <span className="font-bold text-[#176779]">
                      {currency} {Number(buggyPricing.childPassengerPrice ?? 0).toLocaleString()} / Child
                    </span>
                  </div>
                </div>
              )}

              {servicePackages.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1" data-testid="service-packages-details">
                  {servicePackages.map((pkg, idx) => (
                    <div
                      key={pkg.id ?? idx}
                      className="rounded-lg border border-[#E5EAED] bg-[#F8FAFB] p-2.5 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2 font-bold text-[#18282A]">
                        <span>{pkg.name}</span>
                        <span className="text-[#176779] shrink-0">
                          {pkg.currency || currency} {Number(pkg.sellingPrice).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2 text-[11px] text-[#74818A]">
                        {pkg.boatSize && <span>{pkg.boatSize}</span>}
                        {pkg.durationMinutes ? <span>• {formatDurationFromMinutes(pkg.durationMinutes)}</span> : null}
                        {pkg.maxCapacity ? (
                          <span>
                            • Max {pkg.maxCapacity} {isAtv ? "Pax / ATV" : "Pax"}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {pricingTiers.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  {pricingTiers.map((tier, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-[#E5EAED] bg-[#F8FAFB] p-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between font-bold text-[#18282A]">
                        <span>{tier.tierName}</span>
                        <span className="text-[#176779]">
                          {currentRecord.pricingSummary?.currency || "USD"} {tier.price.toLocaleString()}
                        </span>
                      </div>
                      {tier.description && (
                        <p className="text-[11px] text-[#74818A] mt-1">
                          {tier.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

        {/* Itinerary Timeline */}
        {itinerary.length > 0 && (
          <div className="rounded-xl border border-[#E5EAED] p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#176779]">
              <Compass className="h-4 w-4 text-[#176779]" />
              <span>Itinerary Schedule ({itinerary.length} Stops)</span>
            </div>

            <div className="relative pl-5 space-y-3 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#E5EAED]">
              {itinerary.map((stop, idx) => (
                <div key={idx} className="relative text-xs">
                  <div className="absolute -left-[19px] top-1 h-3 w-3 rounded-full border-2 border-[#176779] bg-white" />
                  <div className="flex items-baseline gap-2">
                    {stop.time && (
                      <span className="font-semibold text-[#176779] whitespace-nowrap">
                        {stop.time}
                      </span>
                    )}
                    <span className="font-bold text-[#18282A]">{stop.title}</span>
                  </div>
                  {stop.description && (
                    <p className="text-[#5C6C6E] mt-0.5 leading-relaxed">
                      {stop.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Availability Schedule */}
        <div className="rounded-xl border border-[#E5EAED] p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#176779]">
            <Calendar className="h-4 w-4 text-[#176779]" />
            <span>Availability & Departure Schedule</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-[#18282A]">
            <div className="rounded-lg bg-[#F8FAFB] p-2.5">
              <span className="text-[#74818A] block text-[11px]">Frequency:</span>
              <span className="font-bold">
                {scheduleDetails?.isDaily ? "Daily (7 Days/Week)" : "Specific Days"}
              </span>
            </div>

            <div className="rounded-lg bg-[#F8FAFB] p-2.5">
              <span className="text-[#74818A] block text-[11px]">Capacity / Slot:</span>
              <span className="font-bold">
                {currentRecord.availabilitySummary?.totalCapacity || 25} travelers
              </span>
            </div>

            <div className="rounded-lg bg-[#F8FAFB] p-2.5">
              <span className="text-[#74818A] block text-[11px]">Time Slots:</span>
              <span className="font-bold">
                {scheduleDetails?.timeSlots?.join(", ") || "08:00 AM"}
              </span>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E5EAED]">
          <div className="flex flex-wrap items-center gap-2">
            {isPublished ? (
              <>
                <a
                  href={whatsappShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="tour-details-whatsapp-share-btn"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Share via WhatsApp</span>
                </a>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCopyPublicLink}
                  data-testid="tour-details-copy-link-btn"
                  className="inline-flex items-center gap-1.5 rounded-xl text-xs font-semibold text-[#18282A] hover:bg-[#F8FAFB] cursor-pointer"
                >
                  {copiedLink ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Link2 className="h-3.5 w-3.5 text-[#74818A]" />
                  )}
                  <span>{copiedLink ? "Link Copied!" : "Copy Public Link"}</span>
                </Button>
              </>
            ) : (
              <span
                data-testid="tour-details-share-disabled-note"
                className="text-xs text-[#74818A]"
              >
                Publish this tour to share its public link.
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="rounded-xl text-xs font-semibold text-[#74818A] hover:bg-[#F8FAFB] cursor-pointer"
            >
              Close
            </Button>
            {onEdit && (
              <Button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(currentRecord);
                }}
                data-testid="edit-tour-from-modal-btn"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#176779] px-4 text-xs font-semibold text-white hover:bg-[#125261] transition-colors cursor-pointer"
              >
                <Edit className="h-3.5 w-3.5" />
                <span>Edit Tour Details</span>
              </Button>
            )}
          </div>
        </div>
      </div>
    </Dialog>
  );
}
