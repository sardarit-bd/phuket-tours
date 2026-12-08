export interface BookingDetailsRecord {
  id: string;
  currency?: string | null;
  packageQuantity?: number | null;
  packagePriceSnapshot?: number | string | null;
  package?: {
    id?: string;
    name?: string | null;
  } | null;
  service?: {
    id?: string;
    name?: string | null;
    providerName?: string | null;
    metadata?: Record<string, unknown> | null;
  } | null;
  metadata?: Record<string, unknown> | null;
}

export interface PackageBookingDetailsProps {
  booking: BookingDetailsRecord;
}
