"use client";

import * as React from "react";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, AlertCircle, Loader2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useVerifyEmailMutation } from "@/features/auth/api/auth-api";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [verifyEmail, { isLoading, isSuccess, isError, error, data }] =
    useVerifyEmailMutation();

  React.useEffect(() => {
    if (token) {
      verifyEmail({ token });
    }
  }, [token, verifyEmail]);

  if (!token) {
    return (
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 max-w-md w-full text-center">
        <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">Invalid Verification Link</h2>
        <p className="text-sm text-slate-600 mb-6">
          No verification token was provided in the link. Please check the email you received.
        </p>
        <Button asChild className="w-full bg-emerald-600 hover:bg-emerald-700">
          <Link href="/sign-in">Go to Sign In</Link>
        </Button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 max-w-md w-full text-center">
        <Loader2 className="w-12 h-12 text-emerald-600 animate-spin mx-auto mb-4" />
        <h2 className="text-xl font-bold text-slate-900 mb-2">Verifying Your Email</h2>
        <p className="text-sm text-slate-600">
          Please wait while we verify your email address and link your bookings...
        </p>
      </div>
    );
  }

  if (isError) {
    const errorMsg =
      (error as any)?.data?.message ||
      "Verification failed. The link may have expired or is invalid.";
    return (
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 max-w-md w-full text-center">
        <div className="w-16 h-16 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 mb-2">Verification Failed</h2>
        <p className="text-sm text-slate-600 mb-6">{errorMsg}</p>
        <Button asChild className="w-full bg-emerald-600 hover:bg-emerald-700">
          <Link href="/sign-in">Return to Sign In</Link>
        </Button>
      </div>
    );
  }

  const claimedCount = data?.data?.claimedCount ?? 0;

  return (
    <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 max-w-md w-full text-center">
      <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
        <CheckCircle2 className="w-8 h-8" />
      </div>
      <h2 className="text-xl font-bold text-slate-900 mb-2">Email Verified Successfully!</h2>
      <p className="text-sm text-slate-600 mb-4">
        Your account email has been verified.
        {claimedCount > 0 && (
          <span className="block mt-2 font-medium text-emerald-700">
            We found and automatically linked {claimedCount} previous guest{" "}
            {claimedCount === 1 ? "booking" : "bookings"} to your account!
          </span>
        )}
      </p>
      <div className="space-y-3 pt-2">
        <Button asChild className="w-full bg-emerald-600 hover:bg-emerald-700">
          <Link href="/dashboard/bookings" className="flex items-center justify-center gap-2">
            View My Bookings <ArrowRight className="w-4 h-4" />
          </Link>
        </Button>
        <Button asChild variant="outline" className="w-full">
          <Link href="/tours">Browse More Tours</Link>
        </Button>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center px-4">
      <Suspense
        fallback={
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 max-w-md w-full text-center">
            <Loader2 className="w-12 h-12 text-emerald-600 animate-spin mx-auto mb-4" />
            <h2 className="text-xl font-bold text-slate-900 mb-2">Loading...</h2>
          </div>
        }
      >
        <VerifyEmailContent />
      </Suspense>
    </div>
  );
}
