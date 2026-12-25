"use client";

import * as React from "react";
import { formatBookingRef } from "@/lib/format-booking-ref";
import { LinkIcon, Copy, Check, Share2, AlertCircle, Loader2 } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { formatReportMoney } from "@/features/admin/utils/format";
import { useGenerateStaffPaymentLinkMutation } from "../../api/admin-api";

export interface PaymentLinkDialogProps {
  isOpen: boolean;
  onClose: () => void;
  booking: {
    id: string;
    bookingNumber?: string | null;
    finalPrice?: number | string | null;
    basePrice?: number | string | null;
    currency?: string;
    paymentStatus?: string;
    status?: string;
    customer?: {
      name?: string | null;
      phone?: string | null;
      email?: string | null;
    } | null;
    payments?: Array<{ amount: number | string; status: string }>;
  } | null;
}

export function PaymentLinkDialog({
  isOpen,
  onClose,
  booking,
}: PaymentLinkDialogProps) {
  const [generatePaymentLink, { isLoading }] = useGenerateStaffPaymentLinkMutation();
  const [paymentUrl, setPaymentUrl] = React.useState<string | null>(null);
  const [expiresAt, setExpiresAt] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);

  const isPaid = booking?.paymentStatus === "PAID";
  const finalPrice = Number(booking?.finalPrice ?? booking?.basePrice ?? 0);
  const totalVerifiedPaid = (booking?.payments || [])
    .filter((p) => p.status === "VERIFIED")
    .reduce((sum, p) => sum + Number(p.amount), 0);
  
  // Reconciled paid amount: if marked PAID or verified >= finalPrice, paid amount is finalPrice
  const effectivePaid = isPaid ? Math.max(finalPrice, totalVerifiedPaid) : totalVerifiedPaid;
  const remainingBalance = isPaid ? 0 : Math.max(0, finalPrice - totalVerifiedPaid);
  const currency = booking?.currency || "THB";
  const isFullyPaid = isPaid || remainingBalance <= 0;

  React.useEffect(() => {
    if (isOpen && booking) {
      setPaymentUrl(null);
      setExpiresAt(null);
      setError(null);
      setCopied(false);

      if (isFullyPaid) {
        return;
      }

      // Auto-generate or fetch link when dialog opens for bookings with outstanding balance
      generatePaymentLink({ bookingId: booking.id })
        .unwrap()
        .then((res: any) => {
          const data = res?.data || res;
          if (data?.paymentUrl) {
            setPaymentUrl(data.paymentUrl);
            setExpiresAt(data.expiresAt || null);
          }
        })
        .catch((err: any) => {
          setError(err?.data?.message || err?.message || "Failed to generate payment link");
        });
    }
  }, [isOpen, booking?.id, isFullyPaid]);

  if (!booking) return null;

  const handleCopy = () => {
    if (paymentUrl) {
      navigator.clipboard?.writeText(paymentUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const customerName = booking.customer?.name || "Customer";
  const whatsappText = `Hello ${customerName}, here is your payment link for booking #${formatBookingRef(booking.bookingNumber, booking.id)} (${formatReportMoney(
    remainingBalance,
    currency
  )}): ${paymentUrl}`;

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Customer Payment Link"
      description={`Generate and share a secure payment link for booking #${formatBookingRef(booking.bookingNumber, booking.id)}.`}
      className="max-w-md p-6"
    >
      <div className="space-y-4 pt-2">
        {/* Outstanding Balance Summary */}
        <div className="rounded-xl border border-[#E5EAED] bg-[#F8FAFB] p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#74818A]">Total Booking Price:</span>
            <span className="font-semibold text-[#18282A]">{formatReportMoney(finalPrice, currency)}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#74818A]">Total Paid (Verified):</span>
            <span className="font-semibold text-emerald-700">{formatReportMoney(effectivePaid, currency)}</span>
          </div>
          <div className="flex items-center justify-between text-xs border-t border-[#E5EAED] pt-2">
            <span className="font-bold text-[#18282A]">Outstanding Balance:</span>
            <span className={`font-bold text-sm ${remainingBalance > 0 ? "text-[#176779]" : "text-emerald-700"}`}>
              {formatReportMoney(remainingBalance, currency)}
            </span>
          </div>
        </div>

        {/* Fully Paid Message */}
        {isFullyPaid && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-800 flex items-center gap-2.5">
            <Check className="h-4 w-4 shrink-0 text-emerald-600" />
            <span className="font-medium">This booking is already paid in full. No additional payment is required.</span>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-6 gap-2 text-xs text-[#74818A]">
            <Loader2 className="h-4 w-4 animate-spin text-[#176779]" />
            <span>Generating secure payment link...</span>
          </div>
        )}

        {/* Error State */}
        {error && !isLoading && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Link Card */}
        {paymentUrl && !isLoading && (
          <div className="rounded-xl border border-[#176779]/30 bg-[#F0F7F8] p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-bold text-xs text-[#176779]">
                <LinkIcon className="h-4 w-4" />
                <span>Active Payment Link</span>
              </div>
              {expiresAt && (
                <span className="text-[10px] text-[#74818A]">
                  Expires: {new Date(expiresAt).toLocaleDateString()}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <input
                readOnly
                value={paymentUrl}
                className="flex-1 text-xs bg-white border border-[#CCD7DC] rounded-lg px-2.5 py-1.5 text-[#18282A] font-mono h-9 focus:outline-none"
                data-testid="modal-payment-url-input"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleCopy}
                className="h-9 px-3 bg-white text-xs font-medium text-[#18282A] border-[#CCD7DC] hover:bg-[#F8FAFB] shrink-0"
                data-testid="modal-copy-payment-link-btn"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 mr-1" />
                    <span className="text-emerald-600">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 mr-1" />
                    <span>Copy</span>
                  </>
                )}
              </Button>
            </div>

            <div className="pt-1 flex items-center gap-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(whatsappText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center w-full h-8 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shrink-0 gap-1.5 transition-colors"
                data-testid="modal-whatsapp-share-btn"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>Share via WhatsApp</span>
              </a>
            </div>
          </div>
        )}

        <div className="flex justify-end pt-2 border-t border-[#E5EAED]">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            className="text-xs"
          >
            Close
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
