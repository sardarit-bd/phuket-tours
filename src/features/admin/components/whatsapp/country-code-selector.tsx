"use client";

import * as React from "react";
import { ChevronDown, Search, Check } from "lucide-react";
import type { CountryCode } from "libphonenumber-js";
import {
  filterCountries,
  findCountryByIso,
  type CountryOption,
} from "@/features/whatsapp/utils/country-codes";

interface CountryCodeSelectorProps {
  value: CountryCode;
  onChange: (country: CountryOption) => void;
  id?: string;
}

export function CountryCodeSelector({
  value,
  onChange,
  id = "wa-country-selector",
}: CountryCodeSelectorProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [highlightedIndex, setHighlightedIndex] = React.useState(0);

  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const searchInputRef = React.useRef<HTMLInputElement | null>(null);
  const listRef = React.useRef<HTMLUListElement | null>(null);

  const selectedCountry = React.useMemo(() => findCountryByIso(value), [value]);
  const filteredCountries = React.useMemo(
    () => filterCountries(searchQuery),
    [searchQuery]
  );

  // Reset highlight when search query changes
  React.useEffect(() => {
    setHighlightedIndex(0);
  }, [searchQuery]);

  // Focus search input when opening
  React.useEffect(() => {
    if (isOpen) {
      requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
    } else {
      setSearchQuery("");
    }
  }, [isOpen]);

  // Close on click outside
  React.useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  // Scroll highlighted option into view
  React.useEffect(() => {
    if (!isOpen || !listRef.current) return;
    const optionEl = listRef.current.children[highlightedIndex] as
      | HTMLElement
      | undefined;
    if (optionEl && typeof optionEl.scrollIntoView === "function") {
      optionEl.scrollIntoView({ block: "nearest" });
    }
  }, [highlightedIndex, isOpen]);

  const handleSelect = (country: CountryOption) => {
    onChange(country);
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    if (e.key === "Escape") {
      e.preventDefault();
      setIsOpen(false);
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        filteredCountries.length > 0 ? (prev + 1) % filteredCountries.length : 0
      );
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        filteredCountries.length > 0
          ? (prev - 1 + filteredCountries.length) % filteredCountries.length
          : 0
      );
      return;
    }

    if (e.key === "Enter") {
      e.preventDefault();
      const target = filteredCountries[highlightedIndex];
      if (target) {
        handleSelect(target);
      }
    }
  };

  return (
    <div ref={containerRef} className="relative" onKeyDown={handleKeyDown}>
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label="Select country code"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-border bg-background px-3 py-2.5 text-left text-sm text-foreground hover:border-[#176779]/50 focus:outline-none focus:ring-2 focus:ring-[#176779] transition-colors"
      >
        <span className="flex items-center gap-2 truncate">
          <span className="text-base leading-none" aria-hidden="true">
            {selectedCountry.flag}
          </span>
          <span className="truncate font-medium">{selectedCountry.name}</span>
          <span className="shrink-0 text-muted-foreground">
            (+{selectedCountry.dialCode})
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 z-50 mt-1.5 rounded-xl border border-border bg-card shadow-lg overflow-hidden">
          <div className="border-b border-border p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search country or +code..."
                aria-label="Search country by name, code, or dialing code"
                className="w-full rounded-lg border border-border bg-background py-1.5 pl-8 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#176779]"
              />
            </div>
          </div>

          <ul
            ref={listRef}
            role="listbox"
            aria-label="Countries"
            className="max-h-64 overflow-y-auto py-1"
          >
            {filteredCountries.length === 0 ? (
              <li className="px-3 py-4 text-center text-xs text-muted-foreground">
                No matching countries found.
              </li>
            ) : (
              filteredCountries.map((country, idx) => {
                const isSelected = country.iso === selectedCountry.iso;
                const isHighlighted = idx === highlightedIndex;
                return (
                  <li
                    key={country.iso}
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    onClick={() => handleSelect(country)}
                    className={`flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm transition-colors ${
                      isHighlighted ? "bg-[#176779]/10 text-foreground" : "text-foreground"
                    } ${isSelected ? "font-semibold" : "font-normal"}`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span className="text-base leading-none" aria-hidden="true">
                        {country.flag}
                      </span>
                      <span className="truncate">{country.name}</span>
                      <span className="shrink-0 text-muted-foreground">
                        (+{country.dialCode})
                      </span>
                    </span>
                    {isSelected && (
                      <Check className="h-4 w-4 shrink-0 text-[#176779]" />
                    )}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
