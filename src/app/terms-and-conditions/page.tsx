import type { Metadata } from "next";
import { Container } from "@/components/layout/container";

export const metadata: Metadata = {
  title: "Terms & Conditions | QBIC Travel",
  description:
    "Payment, cancellation, office hours, and booking terms and conditions for QBIC Travel.",
};

export default function TermsAndConditionsPage() {
  return (
    <main className="bg-[#F8FAFB] py-10 sm:py-14 lg:py-16">
      <Container className="max-w-4xl">
          <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 sm:p-10 lg:p-12 shadow-2xs space-y-10 font-outfit text-[#18282A]">
            <header className="border-b border-[#EEF2F3] pb-6">
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#18282A]">
                Terms &amp; Conditions
              </h1>
            </header>

            {/* 1. Payment */}
            <section className="space-y-6">
              <h2 className="text-xl sm:text-2xl font-bold text-[#18282A]">
                1. Payment
              </h2>

              <div className="space-y-5 text-sm sm:text-base leading-relaxed text-[#4A585D]">
                <div className="space-y-2">
                  <h3 className="text-base sm:text-lg font-semibold text-[#18282A]">
                    PayPal
                  </h3>
                  <p>
                    Payment can be made using PayPal or credit card. Funds must be
                    cleared and showing in our account. Before the day of the tour.
                  </p>
                </div>

                <div className="space-y-2">
                  <h3 className="text-base sm:text-lg font-semibold text-[#18282A]">
                    Bank Transfer
                  </h3>
                  <p>
                    Funds can be transferred to our bank account but they must be
                    cleared funds by the time of the tour.
                  </p>
                  <p>
                    Please allow up to 5 working days from foreign banks and you
                    must meet any charges made by the banks.
                  </p>
                  <p>
                    We recommend Wise once set up foreign payments can be done
                    within minutes.
                  </p>
                  <p>
                    Wise referral link:{" "}
                    <a
                      href="https://wise.com/invite/u/carls96"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[#176779] underline underline-offset-2 hover:text-[#125261] break-all"
                    >
                      https://wise.com/invite/u/carls96
                    </a>
                  </p>
                </div>

                <div className="space-y-2">
                  <h3 className="text-base sm:text-lg font-semibold text-[#18282A]">
                    Hotel Meet
                  </h3>
                  <p>
                    If you are already in Phuket and want to book a tour we can
                    come to your hotel to take payment in the following areas:
                  </p>
                  <ul className="list-disc pl-6 space-y-1">
                    <li>Patong</li>
                    <li>Karon</li>
                    <li>Kata</li>
                  </ul>
                  <p>
                    We do however need at least 24 hours’ notice full payment will
                    be required. Cancellation terms still apply.
                  </p>
                </div>

                <div className="space-y-2">
                  <h3 className="text-base sm:text-lg font-semibold text-[#18282A]">
                    Pay Deposit
                  </h3>
                  <p>
                    You can pay a deposit minimum is 1000 baht remainder to be paid
                    on tour.
                  </p>
                  <p>
                    Failure to show up for tour will forfeit payment and we will
                    request full amount on the booking.
                  </p>
                  <p>
                    Tours are booked and paid for by us up front and no refunds
                    given.
                  </p>
                </div>

                <div className="space-y-2">
                  <h3 className="text-base sm:text-lg font-semibold text-[#18282A]">
                    Extra Pickup Charges
                  </h3>
                  <p>
                    Some areas require extra payment for pick up these can be found
                    in the itinerary on the web site.
                  </p>
                  <p>
                    Payment for this can be made to the driver on the day or
                    contact us for more options to pay this.
                  </p>
                </div>
              </div>
            </section>

            {/* 2. Cancellation */}
            <section className="space-y-4 border-t border-[#EEF2F3] pt-8">
              <h2 className="text-xl sm:text-2xl font-bold text-[#18282A]">
                2. Cancellation
              </h2>
              <ol className="list-decimal pl-6 space-y-2.5 text-sm sm:text-base leading-relaxed text-[#4A585D]">
                <li>
                  If for some reason you find you need to cancel please contact us
                  as soon as possible.
                </li>
                <li>7 days’ notice full refund.</li>
                <li>Within 7 days 50 percent refund.</li>
                <li>Within 2 days 20 percent refund.</li>
                <li>Day of tour no refund.</li>
                <li>
                  Deposits to secure places on certain tours such as Jet Skis are
                  none refundable, please check before booking.
                </li>
                <li>
                  Cancellation due to sickness we can sometimes change the date
                  please advise us, as soon as you become ill, there may be a small
                  charge for changing days to cover drivers expense.
                </li>
                <li>
                  Refunds will be made directly through your method of payment.
                  Please allow up to 30 days for this to be cleared on credit
                  cards.
                </li>
                <li>
                  Refunds to PayPal accounts will be minus PayPal fees has of 2021
                  PayPal now keep any fees.
                </li>
              </ol>
            </section>

            {/* 3. Cancellations by Us */}
            <section className="space-y-3 border-t border-[#EEF2F3] pt-8">
              <h2 className="text-xl sm:text-2xl font-bold text-[#18282A]">
                3. Cancellations by Us
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-[#4A585D]">
                If there is bad weather or something happens out of our control and
                the tour needs to be cancelled we will inform you as soon as
                possible and you will be offered full refund or an alternative day.
              </p>
            </section>

            {/* 4. Office Hours */}
            <section className="space-y-4 border-t border-[#EEF2F3] pt-8">
              <h2 className="text-xl sm:text-2xl font-bold text-[#18282A]">
                4. Office Hours
              </h2>
              <ol className="list-decimal pl-6 space-y-2.5 text-sm sm:text-base leading-relaxed text-[#4A585D]">
                <li>The office is open 8am to 9pm.</li>
                <li>
                  Tours can be booked on-line 24 hours a day but for next day
                  bookings you should book before 9pm, if you’re booking after this
                  time please contact us to confirm.
                </li>
              </ol>
            </section>

            {/* 5. Contact Us */}
            <section className="space-y-3 border-t border-[#EEF2F3] pt-8">
              <h2 className="text-xl sm:text-2xl font-bold text-[#18282A]">
                5. Contact Us
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-[#4A585D]">
                Please use the contact form.
              </p>
              <p className="text-sm sm:text-base leading-relaxed text-[#4A585D]">
                <a
                  href="https://www.qbictravel.com/contact/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#176779] underline underline-offset-2 hover:text-[#125261]"
                >
                  Contact Us
                </a>
              </p>
            </section>
          </div>
        </Container>
      </main>
  );
}
