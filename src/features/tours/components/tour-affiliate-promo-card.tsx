"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

interface TourAffiliatePromoCardProps {
  onNavigate?: () => void;
  className?: string;
}

function TravelAffiliateIllustration() {
  return (
    <svg
      viewBox="0 0 220 116"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="mx-auto h-[96px] w-full max-w-[196px] select-none transition-transform duration-300 group-hover:scale-[1.03]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="tourAffBgGlow"
          x1="20"
          y1="8"
          x2="200"
          y2="110"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#3297A3" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.06" />
        </linearGradient>
        <linearGradient
          id="tourAffCardGrad"
          x1="54"
          y1="18"
          x2="166"
          y2="100"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#F0F9FA" />
        </linearGradient>
        <linearGradient
          id="tourAffSeaGrad"
          x1="64"
          y1="56"
          x2="156"
          y2="88"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#3297A3" />
          <stop offset="100%" stopColor="#0E7490" />
        </linearGradient>
        <linearGradient id="tourAffCoinGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>

      {/* Soft Ambient Backdrop */}
      <ellipse cx="110" cy="62" rx="88" ry="44" fill="url(#tourAffBgGlow)" />

      {/* Subtle Decorative Accents */}
      <path
        d="M32 24L33.8 28.5L38.3 30.3L33.8 32.1L32 36.6L30.2 32.1L25.7 30.3L30.2 28.5L32 24Z"
        fill="#3297A3"
        fillOpacity="0.55"
      />
      <path
        d="M188 22L189.4 25.5L193 27L189.4 28.4L188 32L186.6 28.4L183 27L186.6 25.5L188 22Z"
        fill="#F59E0B"
        fillOpacity="0.8"
      />
      <circle cx="42" cy="86" r="3" fill="#38BDF8" fillOpacity="0.45" />
      <circle cx="180" cy="84" r="2.8" fill="#3297A3" fillOpacity="0.4" />

      {/* Central Phuket Travel Card */}
      <rect
        x="56"
        y="18"
        width="108"
        height="78"
        rx="14"
        fill="url(#tourAffCardGrad)"
        stroke="#3297A3"
        strokeOpacity="0.22"
        strokeWidth="1.5"
      />

      {/* Tropical Island & Andaman Sea Scene */}
      <rect x="66" y="28" width="88" height="42" rx="8" fill="#E0F4F7" />
      <circle cx="136" cy="40" r="5.5" fill="#FBBF24" />
      <path
        d="M74 58C77 47 84 43 90 47C94 49 97 54 102 58H74Z"
        fill="#2A8692"
        fillOpacity="0.65"
      />
      <path
        d="M96 58C101 43 110 38 118 44C123 48 126 54 130 58H96Z"
        fill="#3297A3"
      />
      <path
        d="M66 57H154V62C154 66.4183 150.418 70 146 70H74C69.5817 70 66 66.4183 66 62V57Z"
        fill="url(#tourAffSeaGrad)"
      />
      <path
        d="M78 63C84 61 90 65 96 63C102 61 108 65 114 63C120 61 126 65 132 63"
        stroke="#FFFFFF"
        strokeOpacity="0.6"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Share Link Pill Bar */}
      <rect x="66" y="77" width="58" height="10" rx="5" fill="#E6F4F6" />
      <rect
        x="72"
        y="80.75"
        width="32"
        height="2.5"
        rx="1.25"
        fill="#3297A3"
        fillOpacity="0.7"
      />
      <rect x="128" y="77" width="26" height="10" rx="5" fill="#3297A3" />
      <path
        d="M138 82H144M144 82L142 80M144 82L142 84"
        stroke="#FFFFFF"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Floating Reward Coin — Top Right */}
      <g>
        <circle
          cx="166"
          cy="26"
          r="14"
          fill="url(#tourAffCoinGrad)"
          stroke="#FFFFFF"
          strokeWidth="2.5"
        />
        <circle
          cx="166"
          cy="26"
          r="9.5"
          stroke="#FFFBEB"
          strokeOpacity="0.7"
          strokeWidth="1.2"
        />
        <text
          x="166"
          y="30.5"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="12.5"
          fontWeight="800"
          fontFamily="var(--font-roboto), sans-serif"
        >
          $
        </text>
      </g>

      {/* Floating Referral Link Badge — Left */}
      <g>
        <rect
          x="26"
          y="46"
          width="38"
          height="24"
          rx="12"
          fill="#FFFFFF"
          stroke="#3297A3"
          strokeOpacity="0.28"
          strokeWidth="1.5"
        />
        <path
          d="M41.5 58H48.5M43 55H40.5C38.8431 55 37.5 56.3431 37.5 58C37.5 59.6569 38.8431 61 40.5 61H43M47 55H49.5C51.1569 55 52.5 56.3431 52.5 58C52.5 59.6569 51.1569 61 49.5 61H47"
          stroke="#3297A3"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

export function TourAffiliatePromoCard({
  onNavigate,
  className = "",
}: TourAffiliatePromoCardProps) {
  return (
    <Link
      href="/affiliate"
      onClick={onNavigate}
      data-testid="tour-sidebar-affiliate-card"
      className={`group relative block overflow-hidden rounded-2xl border border-[#3297A3]/25 bg-gradient-to-b from-[#EDF8FA] via-[#F6FCFD] to-[#FFFFFF] p-4 sm:p-5 text-center shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#3297A3]/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3297A3] focus-visible:ring-offset-2 ${className}`}
    >
      {/* Subtle decorative corner glow */}
      <div
        className="pointer-events-none absolute -top-10 -right-10 h-24 w-24 rounded-full bg-[#3297A3]/12 blur-xl transition-opacity duration-300 group-hover:opacity-90"
        aria-hidden="true"
      />

      {/* Eyebrow Badge */}
      <div className="relative mb-2 inline-flex items-center gap-1 rounded-full border border-[#3297A3]/20 bg-white/85 px-2.5 py-0.5 text-[11px] font-semibold text-[#176779] shadow-2xs">
        <Sparkles className="h-3 w-3 text-[#3297A3]" aria-hidden="true" />
        <span>Affiliate Program</span>
      </div>

      {/* Subtle Travel Illustration */}
      <div className="relative mb-2">
        <TravelAffiliateIllustration />
      </div>

      {/* Headline & Supporting Copy */}
      <h3 className="font-outfit text-base font-bold tracking-tight text-[#18282A] leading-snug">
        Grow With Us!
      </h3>
      <p className="mt-1.5 text-xs leading-relaxed text-[#556972]">
        Love sharing travel experiences? Join our Affiliate Program and earn by
        referring travelers to PhuketTours.
      </p>

      {/* CTA Button Appearance */}
      <div className="mt-4">
        <span className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#3297A3] px-3.5 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors duration-200 group-hover:bg-[#287D87]">
          <span>Join Our Affiliate Program</span>
          <ArrowRight
            className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </div>
    </Link>
  );
}
