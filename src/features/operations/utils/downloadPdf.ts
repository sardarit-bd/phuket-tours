import { env } from "@/config/env";

/**
 * Downloads a binary file (such as a PDF) from an authenticated API endpoint.
 * Sends credentials (cookies) and Authorization Bearer header if available.
 */
export async function downloadAuthenticatedPdf(
  endpointUrl: string,
  defaultFilename: string,
  token?: string | null
): Promise<void> {
  const baseUrl = env.NEXT_PUBLIC_API_URL.replace(/\/+$/, "");
  const fullUrl = endpointUrl.startsWith("http")
    ? endpointUrl
    : `${baseUrl}${endpointUrl.startsWith("/") ? "" : "/"}${endpointUrl}`;

  const headers: Record<string, string> = {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(fullUrl, {
    method: "GET",
    credentials: "include",
    headers,
  });

  if (!response.ok) {
    let errMsg = `Failed to generate PDF (HTTP ${response.status})`;
    try {
      const errJson = await response.json();
      if (errJson?.message) {
        errMsg = errJson.message;
      }
    } catch {
      // not JSON
    }
    throw new Error(errMsg);
  }

  // Extract filename from Content-Disposition header if available
  let filename = defaultFilename;
  const disposition = response.headers.get("content-disposition");
  if (disposition && disposition.includes("filename=")) {
    const match = disposition.match(/filename="?([^";]+)"?/);
    if (match && match[1]) {
      filename = match[1];
    }
  }

  const blob = await response.blob();
  const blobUrl = window.URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = blobUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.URL.revokeObjectURL(blobUrl);
}
