import {
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js";

export interface CountryOption {
  iso: CountryCode;
  name: string;
  dialCode: string; // digits only, e.g. "880"
  flag: string;
}

export const DEFAULT_COUNTRY_ISO: CountryCode = "BD";

export function isoToFlag(iso: string): string {
  return iso
    .toUpperCase()
    .replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0)));
}

const regionNames =
  typeof Intl !== "undefined" && typeof Intl.DisplayNames !== "undefined"
    ? new Intl.DisplayNames(["en"], { type: "region" })
    : null;

export const ALL_COUNTRIES: readonly CountryOption[] = getCountries()
  .map((iso) => {
    const dialCode = getCountryCallingCode(iso);
    const name = regionNames?.of(iso) || iso;
    return {
      iso,
      name,
      dialCode,
      flag: isoToFlag(iso),
    };
  })
  .sort((a, b) => a.name.localeCompare(b.name));

const COUNTRIES_BY_ISO = new Map<CountryCode, CountryOption>(
  ALL_COUNTRIES.map((c) => [c.iso, c])
);

export function findCountryByIso(iso: CountryCode): CountryOption {
  return COUNTRIES_BY_ISO.get(iso) || COUNTRIES_BY_ISO.get(DEFAULT_COUNTRY_ISO)!;
}

/**
 * Resolves the best matching CountryOption for an existing saved configuration.
 * - If no phone number is configured, defaults to Bangladesh (+880).
 * - If a saved phone number + country code exists, uses libphonenumber-js to detect
 *   the exact country (even for shared dialing codes like +1), falling back to
 *   the first country matching the saved dialing code.
 */
export function resolveCountryFromSavedConfig(
  savedCountryCode?: string | null,
  savedPhoneNumber?: string | null
): CountryOption {
  const cleanCode = (savedCountryCode || "").replace(/\D/g, "");
  const cleanPhone = (savedPhoneNumber || "").trim();

  if (!cleanPhone) {
    return findCountryByIso(DEFAULT_COUNTRY_ISO);
  }

  // Try parsing full international number to resolve shared dialing codes accurately
  if (cleanCode) {
    const parsed = parsePhoneNumberFromString(`+${cleanCode}${cleanPhone.replace(/\D/g, "")}`);
    if (parsed?.country) {
      return findCountryByIso(parsed.country);
    }
  }

  // Preferred primary countries for shared dialing codes when local number is ambiguous
  const preferredByDialCode: Record<string, CountryCode> = {
    "1": "US",
    "44": "GB",
    "61": "AU",
    "66": "TH",
    "880": "BD",
  };
  if (cleanCode && preferredByDialCode[cleanCode]) {
    return findCountryByIso(preferredByDialCode[cleanCode]);
  }

  if (cleanCode) {
    const match = ALL_COUNTRIES.find((c) => c.dialCode === cleanCode);
    if (match) return match;
  }

  return findCountryByIso(DEFAULT_COUNTRY_ISO);
}

export function filterCountries(query: string): CountryOption[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return [...ALL_COUNTRIES];

  const digitsOnly = trimmed.replace(/\D/g, "");
  return ALL_COUNTRIES.filter((c) => {
    if (c.name.toLowerCase().includes(trimmed)) return true;
    if (c.iso.toLowerCase().includes(trimmed)) return true;
    if (`+${c.dialCode}`.includes(trimmed)) return true;
    if (digitsOnly && c.dialCode.includes(digitsOnly)) return true;
    return false;
  });
}

export interface PhoneValidationResult {
  isValid: boolean;
  e164Digits: string; // e.g. "8801712345678" for wa.me
  formattedInternational: string; // e.g. "+880 1712-345678"
}

/**
 * Validates and normalizes a local phone number against the selected ISO country
 * using libphonenumber-js, handling leading zeros according to each country's rules.
 */
export function validateAndNormalizePhone(
  countryIso: CountryCode,
  localPhoneNumber: string
): PhoneValidationResult {
  const trimmed = (localPhoneNumber || "").trim();
  if (!trimmed) {
    return { isValid: false, e164Digits: "", formattedInternational: "" };
  }

  const parsed = parsePhoneNumberFromString(trimmed, countryIso);
  if (!parsed || !parsed.isValid()) {
    return { isValid: false, e164Digits: "", formattedInternational: "" };
  }

  return {
    isValid: true,
    e164Digits: parsed.number.replace(/\D/g, ""),
    formattedInternational: parsed.formatInternational(),
  };
}
