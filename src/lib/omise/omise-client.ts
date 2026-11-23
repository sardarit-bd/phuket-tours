declare global {
  interface Window {
    Omise?: {
      setPublicKey: (key: string) => void;
      createToken: (
        type: "card",
        card: {
          name: string;
          number: string;
          expiration_month: number;
          expiration_year: number;
          security_code: string;
          city?: string;
          postal_code?: string;
        },
        callback: (
          statusCode: number,
          response: {
            object: "token" | "error";
            id?: string;
            code?: string;
            message?: string;
            card?: {
              id: string;
              brand: string;
              last_digits: string;
              expiration_month: number;
              expiration_year: number;
              name: string;
            };
          }
        ) => void
      ) => void;
    };
  }
}

let omiseScriptPromise: Promise<void> | null = null;

export function loadOmiseScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Cannot load Omise.js in SSR environment."));
  }

  if (window.Omise) {
    return Promise.resolve();
  }

  if (omiseScriptPromise) {
    return omiseScriptPromise;
  }

  omiseScriptPromise = new Promise((resolve, reject) => {
    // Check if script element already exists
    const existing = document.querySelector('script[src="https://cdn.omise.co/omise.js"]');
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Failed to load Omise.js")));
      return;
    }

    const script = document.createElement("script");
    script.src = "https://cdn.omise.co/omise.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      omiseScriptPromise = null;
      reject(new Error("Failed to load Omise secure payment library. Please check your internet connection."));
    };
    document.head.appendChild(script);
  });

  return omiseScriptPromise;
}

export interface CardDetails {
  name: string;
  number: string;
  expirationMonth: number;
  expirationYear: number;
  securityCode: string;
}

export async function createOmiseCardToken(
  cardDetails: CardDetails,
  publicKey?: string
): Promise<string> {
  await loadOmiseScript();

  const key = publicKey || process.env.NEXT_PUBLIC_OMISE_PUBLIC_KEY || "";
  if (!key) {
    throw new Error("Omise public key is not configured. Please set NEXT_PUBLIC_OMISE_PUBLIC_KEY.");
  }

  if (!window.Omise) {
    throw new Error("Omise.js library is not available.");
  }

  window.Omise.setPublicKey(key);

  return new Promise((resolve, reject) => {
    window.Omise!.createToken(
      "card",
      {
        name: cardDetails.name.trim(),
        number: cardDetails.number.replace(/\s+/g, ""),
        expiration_month: cardDetails.expirationMonth,
        expiration_year: cardDetails.expirationYear,
        security_code: cardDetails.securityCode.trim(),
      },
      (statusCode, response) => {
        if (statusCode === 200 && response.id) {
          resolve(response.id);
        } else {
          const errMsg =
            response.message ||
            (response.code ? `Omise error: ${response.code}` : "Failed to tokenize credit card.");
          reject(new Error(errMsg));
        }
      }
    );
  });
}
