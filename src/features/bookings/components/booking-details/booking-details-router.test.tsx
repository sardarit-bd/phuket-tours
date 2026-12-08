import * as React from "react";
import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { BookingDetailsRouter } from "./BookingDetailsRouter";

describe("BookingDetailsRouter (6 dedicated package-type Details views + safe fallback)", () => {
  it("renders ONLY GeneralTourBookingDetails for TOUR_PACKAGE", () => {
    render(
      <BookingDetailsRouter
        booking={{
          id: "b-gt",
          currency: "THB",
          service: { name: "Phi Phi Day Trip", metadata: { editorType: "TOUR_PACKAGE" } },
          metadata: {
            transferSnapshot: { transferMode: "NO_TRANSFER", appliedTransferPrice: 0, currency: "THB" },
          },
        }}
      />
    );
    expect(screen.getByTestId("general-tour-booking-details")).toBeInTheDocument();
    expect(screen.getByTestId("transfer-snapshot-no-transfer")).toBeInTheDocument();
    expect(screen.queryByTestId("atv-booking-details")).not.toBeInTheDocument();
    expect(screen.queryByTestId("jetski-booking-details")).not.toBeInTheDocument();
  });

  it("renders ONLY AquaThrillBookingDetails for AQUATHRILL", () => {
    render(
      <BookingDetailsRouter
        booking={{
          id: "b-aq",
          currency: "THB",
          service: { name: "Self-Drive Mini Speedboat", metadata: { editorType: "AQUATHRILL" } },
          metadata: {
            aquaThrillSnapshot: { boatModel: "Mini Speedboat", boatSize: "15 FT", durationLabel: "2 Hours", passengers: 2, sellingPrice: 4500 },
          },
        }}
      />
    );
    expect(screen.getByTestId("aquathrill-booking-details")).toBeInTheDocument();
    expect(screen.getByText(/Mini Speedboat/i)).toBeInTheDocument();
    expect(screen.queryByTestId("buggy-booking-details")).not.toBeInTheDocument();
  });

  it("renders ONLY JetSkiBookingDetails for JETSKI and never ATV fields", () => {
    render(
      <BookingDetailsRouter
        booking={{
          id: "b-js",
          currency: "THB",
          service: { name: "7 Islands Jet Ski", metadata: { editorType: "JETSKI" } },
          metadata: {
            packageItems: [{ packageId: "p1", name: "Yamaha VX 1100", unitPrice: 5000, quantity: 1, riders: 2, subtotal: 5000 }],
          },
        }}
      />
    );
    expect(screen.getByTestId("jetski-booking-details")).toBeInTheDocument();
    expect(screen.getByText(/Yamaha VX 1100/i)).toBeInTheDocument();
    expect(screen.queryByTestId("atv-booking-details")).not.toBeInTheDocument();
  });

  it("renders ONLY AtvBookingDetails for ATV and never Jet Ski fields", () => {
    render(
      <BookingDetailsRouter
        booking={{
          id: "b-atv",
          currency: "THB",
          service: { name: "ATV Phuket", metadata: { editorType: "ATV" } },
          metadata: {
            atvPricingSnapshot: {
              durationLabel: "60 Minutes",
              riderQuantity: 2,
              driverUnitPrice: 1200,
              passengerQuantity: 1,
              passengerUnitPrice: 600,
              subtotal: 3000,
            },
          },
        }}
      />
    );
    expect(screen.getByTestId("atv-booking-details")).toBeInTheDocument();
    expect(screen.queryByTestId("jetski-booking-details")).not.toBeInTheDocument();
  });

  it("renders ONLY BuggyBookingDetails for BUGGY", () => {
    render(
      <BookingDetailsRouter
        booking={{
          id: "b-buggy",
          currency: "THB",
          service: { name: "Buggy 600cc", metadata: { editorType: "BUGGY" } },
          metadata: {
            buggyPricingSnapshot: { buggyModel: "Buggy 600cc", buggyQuantity: 1, riderQuantity: 1, adultPassengerQuantity: 1, subtotal: 2800 },
          },
        }}
      />
    );
    expect(screen.getByTestId("buggy-booking-details")).toBeInTheDocument();
    expect(screen.getByText(/Buggy 600cc/i)).toBeInTheDocument();
    expect(screen.queryByTestId("aquathrill-booking-details")).not.toBeInTheDocument();
  });

  it("renders ONLY SireyElephantsBookingDetails for SIREY_ELEPHANTS", () => {
    render(
      <BookingDetailsRouter
        booking={{
          id: "b-sirey",
          currency: "THB",
          service: { name: "Siray Elephant Care", metadata: { editorType: "SIREY_ELEPHANTS" } },
          metadata: {
            sireyElephantsSnapshot: { programName: "Half-Day Care", adultQuantity: 2, photographySelected: true, subtotal: 4200 },
          },
        }}
      />
    );
    expect(screen.getByTestId("sirey-elephants-booking-details")).toBeInTheDocument();
    expect(screen.getByText(/Half-Day Care/i)).toBeInTheDocument();
    expect(screen.queryByTestId("jetski-booking-details")).not.toBeInTheDocument();
  });

  it("renders safe fallback for UNKNOWN package types without leaking another package UI", () => {
    render(
      <BookingDetailsRouter
        booking={{
          id: "b-unk",
          currency: "THB",
          service: { name: "Mystery", metadata: { editorType: "UNSUPPORTED_FUTURE_TYPE" } },
          metadata: {
            transferSnapshot: { transferMode: "NO_TRANSFER", appliedTransferPrice: 0, currency: "THB" },
          },
        }}
      />
    );
    expect(screen.getByTestId("unsupported-package-details")).toBeInTheDocument();
    expect(screen.getByTestId("transfer-snapshot-no-transfer")).toBeInTheDocument();
    expect(screen.queryByTestId("general-tour-booking-details")).not.toBeInTheDocument();
  });
});
