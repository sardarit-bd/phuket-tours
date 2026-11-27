import Link from "next/link";
import { Container } from "@/components/layout/container";

export default function NotFound() {
  return (
    <main className="bg-[#F8FAFB] flex items-center justify-center py-20 px-4">
      <Container className="max-w-lg text-center">
        <div className="rounded-2xl border border-[#E5EAED] bg-white p-8 sm:p-12 shadow-2xs font-outfit space-y-4">
          <p className="text-5xl sm:text-6xl font-bold tracking-tight text-[#176779]">
            404
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-[#18282A]">
            Page Not Found
          </h1>
          <p className="text-sm sm:text-base text-[#74818A] leading-relaxed">
            The page you are looking for doesn&apos;t exist or may have been moved.
          </p>
          <div className="pt-2">
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-full bg-[#176779] px-6 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#125261]"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </Container>
    </main>
  );
}
