import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { OmiseCardForm } from "./omise-card-form";

describe("OmiseCardForm Component", () => {
  it("renders card input fields and security indicators", () => {
    render(<OmiseCardForm />);

    expect(screen.getByLabelText(/Cardholder Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Card Number/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Expiry Date/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Security Code/i)).toBeInTheDocument();

    expect(screen.getByRole("img", { name: "Visa" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Mastercard" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "American Express" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "UnionPay" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Omise" })).toBeInTheDocument();
  });
});
