import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import authReducer, { setCredentials, setInitialized } from "@/features/auth/slices/auth-slice";
import { baseApi } from "@/lib/api/base-api";
import CheckoutPage from "./page";

// Mock next/navigation
const mockPush = vi.fn();
const mockReplace = vi.fn();
let mockSearchParams = new URLSearchParams("tourId=tour-123");

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
  }),
  useSearchParams: () => mockSearchParams,
}));

// Mock Next Image
vi.mock("next/image", () => ({
  default: ({ src, alt, ...props }: any) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} {...props} />
  ),
}));

const mockTour = {
  id: "tour-123",
  title: "Phi Phi Island Luxury Day Tour",
  destination: "Phi Phi Islands, Thailand",
  duration: "8 hours",
  featuredImage: "https://images.unsplash.com/photo-1537996194471-e657df975ab4",
  description: "Experience the crystal clear waters and limestone cliffs of Maya Bay and Bamboo Island.",
  price: {
    amount: 150,
    currency: "USD",
  },
  pricingTiers: [
    { tierName: "Adult Ticket", price: 150 },
    { tierName: "Child Ticket (4-12)", price: 90 },
    { tierName: "Infant (0-3)", price: 0 },
  ],
};

const { useGetTourByIdQuery } = vi.hoisted(() => ({
  useGetTourByIdQuery: vi.fn(),
}));

vi.mock("@/features/tours/api/tours-api", () => ({
  useGetTourByIdQuery,
}));

function createMockStore(preloadedUser?: any, initialized: boolean = true) {
  const store = configureStore({
    reducer: {
      auth: authReducer,
      [baseApi.reducerPath]: baseApi.reducer,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(baseApi.middleware),
  });

  if (initialized) {
    store.dispatch(setInitialized(true));
  }

  if (preloadedUser) {
    store.dispatch(setCredentials(preloadedUser));
  }

  return store;
}

describe("CheckoutPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParams = new URLSearchParams("tourId=tour-123");
    useGetTourByIdQuery.mockReturnValue({
      data: mockTour,
      isLoading: false,
      isError: false,
    });
  });

  it("renders guest checkout badge and contact inputs for unauthenticated visitors", async () => {
    const store = createMockStore(null, true);

    render(
      <Provider store={store}>
        <CheckoutPage />
      </Provider>
    );

    await screen.findByText("Phi Phi Island Luxury Day Tour");

    expect(screen.getByText("Booking as a Guest — Fast, Easy & Secure")).toBeInTheDocument();
    expect(screen.getByText(/2. Traveler Contact Details \(Guest Checkout\)/i)).toBeInTheDocument();
    expect(screen.getByTestId("checkout-name-input")).toBeInTheDocument();
    expect(screen.getByTestId("checkout-email-input")).toBeInTheDocument();
  });

  it("renders tour details and pricing breakdown for authenticated customers", async () => {
    const store = createMockStore({
      id: "cust-1",
      email: "traveler@example.com",
      name: "John Traveler",
      role: "customer",
    });

    render(
      <Provider store={store}>
        <CheckoutPage />
      </Provider>
    );

    expect(await screen.findByText("Phi Phi Island Luxury Day Tour")).toBeInTheDocument();
    expect(screen.getByText("Phi Phi Islands, Thailand")).toBeInTheDocument();

    expect(screen.getByText("Total Amount")).toBeInTheDocument();
    expect(screen.getByText("3. Payment Method Selection")).toBeInTheDocument();
    expect(screen.getByTestId("checkout-total-price")).toHaveTextContent("$150");
  });

  it("increments guest counters and dynamically updates price breakdown", async () => {
    const store = createMockStore({
      id: "cust-1",
      email: "traveler@example.com",
      name: "John Traveler",
      role: "customer",
    });

    render(
      <Provider store={store}>
        <CheckoutPage />
      </Provider>
    );

    await screen.findByText("Phi Phi Island Luxury Day Tour");

    // Adults counter starts at 1 ($150). Increment children (1 x $90)
    const childIncrement = screen.getByTestId("children-increment");
    fireEvent.click(childIncrement);

    // 1 adult ($150) + 1 child ($90) = $240
    await waitFor(() => {
      expect(screen.getByTestId("checkout-total-price")).toHaveTextContent("$240");
    });
  });

  it("renders Omise card form as the primary card payment option with authentic brand logos", async () => {
    const store = createMockStore({
      id: "cust-1",
      email: "traveler@example.com",
      name: "John Traveler",
      role: "customer",
    });

    render(
      <Provider store={store}>
        <CheckoutPage />
      </Provider>
    );

    await screen.findByText("Phi Phi Island Luxury Day Tour");

    expect(screen.getByText("Credit / Debit Card (Omise)")).toBeInTheDocument();
    expect(screen.getByTestId("omise-card-form")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Visa" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Mastercard" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "American Express" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "UnionPay" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Omise" })).toBeInTheDocument();
    expect(screen.getByText(/Encrypted card processing powered by/i)).toBeInTheDocument();
  });

  it("does not render Bank Transfer or Cash payment options to customers", async () => {
    const store = createMockStore({
      id: "cust-1",
      email: "traveler@example.com",
      name: "John Traveler",
      role: "customer",
    });

    render(
      <Provider store={store}>
        <CheckoutPage />
      </Provider>
    );

    await screen.findByText("Phi Phi Island Luxury Day Tour");

    expect(screen.queryByTestId("payment-method-bank")).not.toBeInTheDocument();
    expect(screen.queryByTestId("payment-method-cash")).not.toBeInTheDocument();
    expect(screen.queryByText(/Direct Bank Transfer/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Cash at Pier/i)).not.toBeInTheDocument();
  });

  it("enforces mandatory hotel name and room number fields and rejects submission if empty", async () => {
    const store = createMockStore({
      id: "cust-1",
      email: "traveler@example.com",
      name: "John Traveler",
      role: "customer",
    });

    // Provide a tour with pickup zones to trigger hotel info fields
    useGetTourByIdQuery.mockReturnValue({
      data: {
        ...mockTour,
        pickupZones: [
          {
            id: "z1",
            zoneName: "Patong Beach",
            surchargeAmount: 0,
            surchargeUnit: "PER_BOOKING",
            currency: "USD",
            morningPickupTime: "07:45",
            afternoonPickupTime: "12:30",
            isActive: true,
          },
        ],
      },
      isLoading: false,
      isError: false,
    });

    render(
      <Provider store={store}>
        <CheckoutPage />
      </Provider>
    );

    await screen.findByText("Phi Phi Island Luxury Day Tour");

    // Preload phone number for user so only hotel name & room number remain empty
    const phoneInput = screen.getByTestId("checkout-phone-input");
    fireEvent.change(phoneInput, { target: { value: "+66 81 234 5678" } });

    // Click submit button without filling hotel information
    const submitBtn = screen.getByTestId("checkout-submit-btn");
    fireEvent.click(submitBtn);

    // Validation error should show
    expect(await screen.findByText(/Hotel Name is required for pickup coordination/i)).toBeInTheDocument();
    expect(screen.getByText(/Room Number is required for tour driver pickup/i)).toBeInTheDocument();
    expect(screen.getByTestId("checkout-error-alert")).toHaveTextContent(/Please complete all mandatory fields/i);

    // Enter hotel name & room number
    const hotelInput = screen.getByTestId("checkout-hotel-name-input");
    const roomInput = screen.getByTestId("checkout-room-number-input");
    fireEvent.change(hotelInput, { target: { value: "Grand Mercure Patong" } });
    fireEvent.change(roomInput, { target: { value: "402" } });

    // Errors clear
    expect(screen.queryByText(/Hotel Name is required/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Room Number is required/i)).not.toBeInTheDocument();
  });

  it("updates pickup time and pier arrival cutoff dynamically when departure session changes", async () => {
    const store = createMockStore({
      id: "cust-1",
      email: "traveler@example.com",
      name: "John Traveler",
      role: "customer",
    });

    useGetTourByIdQuery.mockReturnValue({
      data: {
        ...mockTour,
        timeSlots: [
          { id: "ts-morning", name: "Morning Session", departureTime: "09:00", isActive: true },
          { id: "ts-afternoon", name: "Afternoon Session", departureTime: "13:30", isActive: true },
        ],
        pickupZones: [
          {
            id: "z1",
            zoneName: "Maikhao, Nai Yang, Nai Thon",
            surchargeAmount: 2000,
            surchargeUnit: "PER_VEHICLE",
            currency: "THB",
            morningPickupTime: "07:00",
            afternoonPickupTime: "12:00",
            morningPierArrival: "08:30 AM",
            afternoonPierArrival: "12:30 PM",
            isActive: true,
          },
        ],
      },
      isLoading: false,
      isError: false,
    });

    render(
      <Provider store={store}>
        <CheckoutPage />
      </Provider>
    );

    await screen.findByText("Phi Phi Island Luxury Day Tour");

    // Morning session is selected by default -> 07:00 and 08:30 AM
    expect(screen.getAllByText("07:00").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("08:30 AM")).toBeInTheDocument();

    // Click afternoon session
    const afternoonSession = screen.getByText("Afternoon Session");
    fireEvent.click(afternoonSession);

    // Pickup time should update to 12:00 and arrival cutoff to 12:30 PM
    expect(screen.getAllByText("12:00").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("12:30 PM")).toBeInTheDocument();
  });

  it("renders single passenger counter within speedboat package card and constrains to capacity", async () => {
    const store = createMockStore({
      id: "cust-1",
      email: "traveler@example.com",
      name: "John Traveler",
      role: "customer",
    });

    useGetTourByIdQuery.mockReturnValue({
      data: {
        ...mockTour,
        pricingType: "PER_PACKAGE",
        packages: [
          {
            id: "pkg-speedboat-1",
            name: "AquaThrill 35ft Speedboat",
            sellingPrice: 25000,
            currency: "THB",
            minPax: 2,
            maxCapacity: 6,
            isActive: true,
          },
          {
            id: "pkg-speedboat-2",
            name: "AquaThrill 45ft Speedboat",
            sellingPrice: 40000,
            currency: "THB",
            minPax: 4,
            maxCapacity: 12,
            isActive: true,
          },
        ],
      },
      isLoading: false,
      isError: false,
    });

    render(
      <Provider store={store}>
        <CheckoutPage />
      </Provider>
    );

    await screen.findByText("Phi Phi Island Luxury Day Tour");

    // Passenger counter should be located inside package card
    const packageCard = screen.getByTestId("package-selection-card");
    expect(packageCard).toContainElement(screen.getByText("Number of Passengers"));
    expect(screen.getByText(/Maximum capacity: 6 passengers/i)).toBeInTheDocument();
    
    // Travel Date card does not have duplicate passenger counter or Adults/Children/Infants
    expect(screen.queryByText("Adults (12+)")).not.toBeInTheDocument();
    expect(screen.queryByText("Children (4-11)")).not.toBeInTheDocument();
    expect(screen.getAllByText("Number of Passengers").length).toBe(1);

    const countDisplay = screen.getByTestId("passengers-count");
    const decrementBtn = screen.getByTestId("passengers-decrement");
    const incrementBtn = screen.getByTestId("passengers-increment");

    // Starts clamped to minPax (2)
    expect(countDisplay).toHaveTextContent("2");
    expect(decrementBtn).toBeDisabled();

    // Increment to 3
    fireEvent.click(incrementBtn);
    expect(countDisplay).toHaveTextContent("3");
    expect(decrementBtn).not.toBeDisabled();

    // Switch to larger package (minPax: 4, maxCapacity: 12)
    const secondPackageCard = screen.getByTestId("package-card-pkg-speedboat-2");
    fireEvent.click(secondPackageCard);

    // Dynamic passenger counter for the active single selected package
    const secondCountDisplay = screen.getByTestId("passengers-count");
    expect(secondCountDisplay).toHaveTextContent("4");
    expect(screen.getByText(/Maximum capacity: 12 passengers/i)).toBeInTheDocument();
  });

  it("renders SingleDatePicker for travel date selection", async () => {
    const store = createMockStore({
      id: "cust-1",
      email: "traveler@example.com",
      name: "John Traveler",
      role: "customer",
    });

    render(
      <Provider store={store}>
        <CheckoutPage />
      </Provider>
    );

    await screen.findByText("Phi Phi Island Luxury Day Tour");

    // SingleDatePicker trigger button exists
    const datePickerTrigger = screen.getByTestId("checkout-date-input");
    expect(datePickerTrigger).toBeInTheDocument();
  });

  it("renders mandatory hotel name, room number, and pickup point for standard tours without pickupZones and blocks submission until completed", async () => {
    const store = createMockStore({
      id: "cust-1",
      email: "traveler@example.com",
      name: "John Traveler",
      role: "customer",
    });

    render(
      <Provider store={store}>
        <CheckoutPage />
      </Provider>
    );

    await screen.findByText("Phi Phi Island Luxury Day Tour");

    expect(screen.getByTestId("standard-hotel-pickup-card")).toBeInTheDocument();
    const hotelInput = screen.getByTestId("checkout-hotel-name-input");
    const roomInput = screen.getByTestId("checkout-room-number-input");
    const pickupPointInput = screen.getByTestId("checkout-pickup-point-input");
    expect(hotelInput).toBeInTheDocument();
    expect(roomInput).toBeInTheDocument();
    expect(pickupPointInput).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/\+66 81 234 5678/i), {
      target: { value: "+66812345678" },
    });

    // Submit with hotel name, room number, and pickup point missing
    fireEvent.click(screen.getByRole("button", { name: /Pay/i }));
    const alert = await screen.findByTestId("checkout-error-alert");
    expect(alert).toHaveTextContent(/Hotel Name, Room Number, Pickup Point \/ Location/i);
    expect(screen.getByText(/Pickup Point \/ Location is required for driver pickup/i)).toBeInTheDocument();

    // Fill hotel name and room number only -> still blocked by missing Pickup Point / Location
    fireEvent.change(hotelInput, { target: { value: "Grand Mercure Patong" } });
    fireEvent.change(roomInput, { target: { value: "402" } });
    fireEvent.click(screen.getByRole("button", { name: /Pay/i }));
    const alertMissingPickup = await screen.findByTestId("checkout-error-alert");
    expect(alertMissingPickup).toHaveTextContent(/Pickup Point \/ Location/i);

    // Fill Pickup Point / Location -> inline error clears
    fireEvent.change(pickupPointInput, { target: { value: "Main Lobby" } });
    expect(screen.queryByText(/Pickup Point \/ Location is required for driver pickup/i)).not.toBeInTheDocument();
  });

  it("supports selecting 5 Jet Skis and 4 independent riders with THB 34,500 total", async () => {
    const store = createMockStore({
      id: "cust-1",
      email: "traveler@example.com",
      name: "John Traveler",
      role: "customer",
    });

    useGetTourByIdQuery.mockReturnValue({
      data: {
        ...mockTour,
        title: "Jet Ski Island Safari",
        categoryName: "Jet Ski",
        pricingType: "PER_PACKAGE",
        price: { amount: 6900, currency: "THB", hasPrice: true },
        packages: [
          {
            id: "pkg-seadoo-1630",
            name: "Sea-Doo 1630 High Performance Safari",
            durationMinutes: 240,
            minPax: 1,
            maxCapacity: 2,
            sellingPrice: 6900,
            currency: "THB",
            isActive: true,
            sortOrder: 0,
          },
        ],
      },
      isLoading: false,
      isError: false,
    });

    render(
      <Provider store={store}>
        <CheckoutPage />
      </Provider>
    );

    await screen.findByText("Jet Ski Island Safari");

    const qtyIncrement = screen.getByTestId("jetski-quantity-increment");
    const qtyCount = screen.getByTestId("jetski-quantity-count");
    const riderIncrement = screen.getByTestId("passengers-increment");
    const riderCount = screen.getByTestId("passengers-count");

    // Increment Jet Skis from 1 -> 5
    for (let i = 0; i < 4; i++) {
      fireEvent.click(qtyIncrement);
    }
    expect(qtyCount).toHaveTextContent("5");

    // Increment Riders from 1 -> 4 (independent of 5 Jet Skis, allowed up to 5 * 2 = 10)
    for (let i = 0; i < 3; i++) {
      fireEvent.click(riderIncrement);
    }
    expect(riderCount).toHaveTextContent("4");

    // Subtotal reflects 5 x 6,900 = 34,500
    expect(screen.getByTestId("package-subtotal-price")).toHaveTextContent(/34,500/);
  });

  it("renders Jet Ski UI via metadata.editorType='JETSKI' even when title/category omit 'Jet Ski', and never renders Speedboat UI", async () => {
    const store = createMockStore({
      id: "cust-1",
      email: "traveler@example.com",
      name: "John Traveler",
      role: "customer",
    });

    useGetTourByIdQuery.mockReturnValue({
      data: {
        ...mockTour,
        title: "Sunrise 6 Islands Safari",
        categoryName: "Water Sports",
        pricingType: "PER_PACKAGE",
        editorType: "JETSKI",
        metadata: { editorType: "JETSKI", operator: "SUNRISE" },
        price: { amount: 6900, currency: "THB", hasPrice: true },
        packages: [
          {
            id: "pkg-seadoo-1630",
            name: "Sea-Doo 1630",
            durationMinutes: 240,
            minPax: 1,
            maxCapacity: 2,
            sellingPrice: 6900,
            currency: "THB",
            isActive: true,
            sortOrder: 0,
          },
        ],
      },
      isLoading: false,
      isError: false,
    });

    render(
      <Provider store={store}>
        <CheckoutPage />
      </Provider>
    );

    await screen.findByText("Sunrise 6 Islands Safari");

    expect(screen.getByText("Jet Ski Model & Safari Package")).toBeInTheDocument();
    expect(screen.getAllByText("Number of Jet Skis")).toHaveLength(1);
    expect(screen.getAllByText("Number of Riders")).toHaveLength(1);
    expect(screen.getByTestId("jetski-combined-totals")).toBeInTheDocument();
    expect(screen.queryByText("Speedboat Variant & Charter Duration")).not.toBeInTheDocument();
    expect(screen.queryByText("Number of Passengers")).not.toBeInTheDocument();
  });

  it("renders AquaThrill Speedboat Variant & Number of Passengers without Jet Ski quantity controls", async () => {
    const store = createMockStore({
      id: "cust-1",
      email: "traveler@example.com",
      name: "John Traveler",
      role: "customer",
    });

    useGetTourByIdQuery.mockReturnValue({
      data: {
        ...mockTour,
        title: "AquaThrill Private Charter",
        categoryName: "Private Boat",
        pricingType: "PER_PACKAGE",
        editorType: "AQUATHRILL",
        metadata: { editorType: "AQUATHRILL", operator: "AQUATHRILL" },
        price: { amount: 18000, currency: "THB", hasPrice: true },
        packages: [
          {
            id: "pkg-boat-half",
            name: "Half Day Speedboat Charter",
            durationMinutes: 240,
            minPax: 1,
            maxCapacity: 8,
            sellingPrice: 18000,
            currency: "THB",
            isActive: true,
            sortOrder: 0,
          },
        ],
      },
      isLoading: false,
      isError: false,
    });

    render(
      <Provider store={store}>
        <CheckoutPage />
      </Provider>
    );

    await screen.findByText("AquaThrill Private Charter");

    expect(screen.getByText("Speedboat Variant & Charter Duration")).toBeInTheDocument();
    expect(screen.getByText("Number of Passengers")).toBeInTheDocument();
    expect(screen.queryByText("Jet Ski Model & Safari Package")).not.toBeInTheDocument();
    const totalsCard = screen.getByTestId("aquathrill-combined-totals");
    expect(totalsCard).toBeInTheDocument();
    expect(totalsCard).toHaveTextContent(/Selected:\s*1 Speedboat\s*•\s*1 Passenger/i);
  });

  it("preserves Sirey Elephants and General Tour checkout interfaces without Jet Ski or Speedboat controls", async () => {
    const store = createMockStore({
      id: "cust-1",
      email: "traveler@example.com",
      name: "John Traveler",
      role: "customer",
    });

    useGetTourByIdQuery.mockReturnValue({
      data: {
        ...mockTour,
        title: "Sirey Sanctuary Experience",
        categoryName: "Wildlife",
        pricingType: "PER_PERSON",
        editorType: "SIREY_ELEPHANTS",
        metadata: { editorType: "SIREY_ELEPHANTS" },
        price: { amount: 3000, currency: "THB", hasPrice: true },
        packages: [
          {
            id: "prog-2",
            name: "Program 2: Feed & Bathe",
            durationMinutes: 180,
            minPax: 1,
            maxCapacity: 20,
            sellingPrice: 3000,
            currency: "THB",
            isActive: true,
            sortOrder: 0,
          },
        ],
      },
      isLoading: false,
      isError: false,
    });

    render(
      <Provider store={store}>
        <CheckoutPage />
      </Provider>
    );

    await screen.findByText("Sirey Sanctuary Experience");

    expect(screen.queryByText("Jet Ski Model & Safari Package")).not.toBeInTheDocument();
    expect(screen.queryByText("Speedboat Variant & Charter Duration")).not.toBeInTheDocument();
    expect(screen.queryByTestId("jetski-quantity-count")).not.toBeInTheDocument();

    // Passenger selection is rendered immediately below Sanctuary Program Selection
    expect(screen.getByTestId("sanctuary-passengers-card")).toBeInTheDocument();
    expect(screen.queryByTestId("standard-passengers-card")).not.toBeInTheDocument();
  });

  it("renders Passenger Selection directly below Sanctuary Program Selection with program-based pricing", async () => {
    const store = createMockStore({
      id: "cust-1",
      email: "traveler@example.com",
      name: "John Traveler",
      role: "customer",
    });

    useGetTourByIdQuery.mockReturnValue({
      data: {
        ...mockTour,
        title: "Sirey Ethical Elephant Care & Sanctuary Experience",
        categoryName: "Sanctuary",
        pricingType: "PER_PERSON",
        editorType: "SIREY_ELEPHANTS",
        metadata: {
          editorType: "SIREY_ELEPHANTS",
          operator: "SIREY",
          programs: [
            {
              id: "pkg-prog-1",
              name: "Program 1: Feed, Care & Walk Experience",
              adultPrice: 2500,
              childPrice: 900,
            },
            {
              id: "pkg-prog-2",
              name: "Program 2: Feed, Bathe & Natural Beach Walk",
              adultPrice: 3200,
              childPrice: 2500,
            },
          ],
        },
        price: { amount: 2500, currency: "THB", hasPrice: true },
        packages: [
          {
            id: "pkg-prog-1",
            name: "Program 1: Feed, Care & Walk Experience",
            durationMinutes: 180,
            minPax: 1,
            maxCapacity: 25,
            sellingPrice: 2500,
            currency: "THB",
            isActive: true,
            sortOrder: 0,
          },
          {
            id: "pkg-prog-2",
            name: "Program 2: Feed, Bathe & Natural Beach Walk",
            durationMinutes: 240,
            minPax: 1,
            maxCapacity: 25,
            sellingPrice: 3200,
            currency: "THB",
            isActive: true,
            sortOrder: 1,
          },
        ],
      },
      isLoading: false,
      isError: false,
    });

    render(
      <Provider store={store}>
        <CheckoutPage />
      </Provider>
    );

    await screen.findByText("Sirey Ethical Elephant Care & Sanctuary Experience");

    // 1. Program selection card exists
    const programCard = screen.getByTestId("elephant-program-selection-card");
    expect(programCard).toBeInTheDocument();
    expect(screen.getByText("Sanctuary Program Selection")).toBeInTheDocument();

    // 2. Sanctuary Passenger Selection card exists immediately below program selection
    const passengerCard = screen.getByTestId("sanctuary-passengers-card");
    expect(passengerCard).toBeInTheDocument();
    expect(passengerCard.compareDocumentPosition(programCard)).toBe(Node.DOCUMENT_POSITION_PRECEDING);

    // Initial pricing with Program 1 (Adult: 2500 THB, Child: 900 THB)
    expect(screen.getByText("Adults (12+)")).toBeInTheDocument();
    expect(screen.getByText("Children (4–11)")).toBeInTheDocument();
    expect(screen.getByText("Infants (0–3)")).toBeInTheDocument();

    expect(screen.getByTestId("adults-count")).toHaveTextContent("1");
    expect(screen.getByTestId("children-count")).toHaveTextContent("0");
    expect(screen.getByTestId("infants-count")).toHaveTextContent("0");

    // Total should initially be 1 Adult = 2,500 THB
    expect(screen.getByTestId("checkout-total-price")).toHaveTextContent("THB 2,500");

    // Increment children (1 child @ 900 THB) -> Total = 3,400 THB
    fireEvent.click(screen.getByTestId("children-increment"));
    expect(screen.getByTestId("children-count")).toHaveTextContent("1");
    expect(screen.getByTestId("checkout-total-price")).toHaveTextContent("THB 3,400");

    // Switch to Program 2 (Adult: 3200 THB, Child: 2500 THB)
    fireEvent.click(screen.getByTestId("program-option-pkg-prog-2"));
    // Price recalculates immediately: 1 Adult (3,200) + 1 Child (2,500) = 5,700 THB
    expect(screen.getByTestId("checkout-total-price")).toHaveTextContent("THB 5,700");

    // Increment infants (Infants 0-3 are Free) -> Total remains 5,700 THB
    fireEvent.click(screen.getByTestId("infants-increment"));
    expect(screen.getByTestId("infants-count")).toHaveTextContent("1");
    expect(screen.getByTestId("checkout-total-price")).toHaveTextContent("THB 5,700");

    // General tour passenger card must NOT be present
    expect(screen.queryByTestId("standard-passengers-card")).not.toBeInTheDocument();
  });

  it("renders single Passengers section and keeps Travel Date section dedicated without duplicate passenger selectors", async () => {
    const store = createMockStore({
      id: "cust-1",
      email: "traveler@example.com",
      name: "John Traveler",
      role: "customer",
    });

    render(
      <Provider store={store}>
        <CheckoutPage />
      </Provider>
    );

    await screen.findByText("Phi Phi Island Luxury Day Tour");

    // Travel Date heading exists without "Travel Schedule & Guests"
    expect(screen.getByRole("heading", { name: "Travel Date" })).toBeInTheDocument();
    expect(screen.queryByText("Travel Schedule & Guests")).not.toBeInTheDocument();

    // Single Passengers card exists
    expect(screen.getByTestId("standard-passengers-card")).toBeInTheDocument();
    expect(screen.getAllByTestId("adults-count")).toHaveLength(1);
    expect(screen.getAllByTestId("children-count")).toHaveLength(1);
    expect(screen.getAllByTestId("infants-count")).toHaveLength(1);
  });

  it("renders Buggy-specific section title and controls without Jet Ski terminology or duplicate passenger controls", async () => {
    const store = createMockStore({
      id: "cust-1",
      email: "traveler@example.com",
      name: "John Traveler",
      role: "customer",
    });

    useGetTourByIdQuery.mockReturnValue({
      data: {
        ...mockTour,
        title: "Phuket Extreme 600cc Off-Road Buggy Adventure",
        categoryName: "Off-Road Adventure",
        pricingType: "PER_PACKAGE",
        editorType: "BUGGY",
        operator: "BUGGY_EXPEDITION",
        metadata: {
          editorType: "BUGGY",
          operator: "BUGGY_EXPEDITION",
          buggyPricingConfig: {
            currency: "THB",
            buggyCharterPrice: 3800,
            riderPrice: 3800,
            adultPassengerPrice: 1200,
            childPassengerPrice: 800,
          },
        },
        price: { amount: 3800, currency: "THB", hasPrice: true },
        packages: [
          {
            id: "pkg-buggy-600",
            name: "CFMoto 600cc Trail Buggy",
            durationMinutes: 120,
            minPax: 1,
            maxCapacity: 2,
            sellingPrice: 3800,
            currency: "THB",
            isActive: true,
            sortOrder: 0,
          },
        ],
      },
      isLoading: false,
      isError: false,
    });

    render(
      <Provider store={store}>
        <CheckoutPage />
      </Provider>
    );

    await screen.findByText("Phuket Extreme 600cc Off-Road Buggy Adventure");

    // Title should be Buggy Model & Package Selection
    expect(screen.getByText("Buggy Model & Package Selection")).toBeInTheDocument();
    expect(screen.getByText("Per Buggy")).toBeInTheDocument();

    // Jet Ski terminology must NOT appear
    expect(screen.queryByText("Jet Ski Model & Safari Package")).not.toBeInTheDocument();
    expect(screen.queryByText("Per Jet Ski")).not.toBeInTheDocument();
    expect(screen.queryByText("Number of Jet Skis")).not.toBeInTheDocument();
    expect(screen.queryByTestId("jetski-quantity-count")).not.toBeInTheDocument();

    // Buggy configuration card should be rendered
    expect(screen.getByTestId("buggy-checkout-section")).toBeInTheDocument();
    expect(screen.getByTestId("buggy-qty-count")).toHaveTextContent("1");
    expect(screen.getByTestId("buggy-riders-count")).toHaveTextContent("1");
    expect(screen.getByTestId("buggy-adult-passengers-count")).toHaveTextContent("0");
    expect(screen.getByTestId("buggy-child-passengers-count")).toHaveTextContent("0");

    // Standard passenger card must NOT be rendered (no duplicate controls)
    expect(screen.queryByTestId("standard-passengers-card")).not.toBeInTheDocument();

    // Capacity check: initially 1 seat out of 2 used
    expect(screen.getByText(/1 \/ 2 seats/i)).toBeInTheDocument();

    // Pricing breakdown check: 1 rider @ 3,800 THB = 3,800 THB
    expect(screen.getByTestId("buggy-estimated-total")).toHaveTextContent("THB 3,800");
    expect(screen.getByTestId("checkout-total-price")).toHaveTextContent("THB 3,800");
  });

  it("updates capacity dynamically when buggy quantity changes and prevents exceeding max capacity", async () => {
    const store = createMockStore({
      id: "cust-1",
      email: "traveler@example.com",
      name: "John Traveler",
      role: "customer",
    });

    useGetTourByIdQuery.mockReturnValue({
      data: {
        ...mockTour,
        title: "Phuket Extreme 600cc Off-Road Buggy Adventure",
        categoryName: "Off-Road Adventure",
        pricingType: "PER_PACKAGE",
        editorType: "BUGGY",
        operator: "BUGGY_EXPEDITION",
        metadata: {
          editorType: "BUGGY",
          operator: "BUGGY_EXPEDITION",
          buggyPricingConfig: {
            currency: "THB",
            riderPrice: 3800,
            adultPassengerPrice: 1200,
            childPassengerPrice: 800,
          },
        },
        price: { amount: 3800, currency: "THB", hasPrice: true },
        packages: [
          {
            id: "pkg-buggy-600",
            name: "CFMoto 600cc Trail Buggy",
            durationMinutes: 120,
            minPax: 1,
            maxCapacity: 2,
            sellingPrice: 3800,
            currency: "THB",
            isActive: true,
            sortOrder: 0,
          },
        ],
      },
      isLoading: false,
      isError: false,
    });

    render(
      <Provider store={store}>
        <CheckoutPage />
      </Provider>
    );

    await screen.findByText("Phuket Extreme 600cc Off-Road Buggy Adventure");

    // Add 1 adult passenger: seats become 2 / 2
    fireEvent.click(screen.getByTestId("buggy-adult-passengers-inc"));
    expect(screen.getByText(/2 \/ 2 seats/i)).toBeInTheDocument();
    expect(screen.getByTestId("buggy-adult-passengers-count")).toHaveTextContent("1");

    // Now capacity is full (2/2). Adult passenger inc and child passenger inc should be disabled
    expect(screen.getByTestId("buggy-adult-passengers-inc")).toBeDisabled();
    expect(screen.getByTestId("buggy-child-passengers-inc")).toBeDisabled();

    // Pricing: 1 Rider (3800) + 1 Adult Passenger (1200) = 5000 THB
    expect(screen.getByTestId("buggy-estimated-total")).toHaveTextContent("THB 5,000");
    expect(screen.getByTestId("checkout-total-price")).toHaveTextContent("THB 5,000");

    // Increase Buggy quantity to 2 -> Capacity expands to 4 seats
    fireEvent.click(screen.getByTestId("buggy-qty-inc"));
    expect(screen.getByTestId("buggy-qty-count")).toHaveTextContent("2");
    expect(screen.getByText(/2 \/ 4 seats/i)).toBeInTheDocument();

    // Buttons should now be enabled again
    expect(screen.getByTestId("buggy-child-passengers-inc")).not.toBeDisabled();

    // Add 2 child passengers (occupancy becomes 4/4)
    fireEvent.click(screen.getByTestId("buggy-child-passengers-inc"));
    fireEvent.click(screen.getByTestId("buggy-child-passengers-inc"));
    expect(screen.getByTestId("buggy-child-passengers-count")).toHaveTextContent("2");
    expect(screen.getByText(/4 \/ 4 seats/i)).toBeInTheDocument();

    // Price: 1 Rider (3800) + 1 Adult (1200) + 2 Children (2x800=1600) = 6600 THB
    expect(screen.getByTestId("buggy-estimated-total")).toHaveTextContent("THB 6,600");
    expect(screen.getByTestId("checkout-total-price")).toHaveTextContent("THB 6,600");
  });

  it("displays Jet Ski model weight when configured, omits weight when missing, and never displays minute-based duration on Jet Ski cards", async () => {
    const store = createMockStore({
      id: "cust-1",
      email: "traveler@example.com",
      name: "John Traveler",
      role: "customer",
    });

    useGetTourByIdQuery.mockReturnValue({
      data: {
        ...mockTour,
        title: "Phuket 7 Islands Jet Ski Safari",
        duration: "4 Hours",
        pricingType: "PER_PACKAGE",
        editorType: "JETSKI",
        metadata: { editorType: "JETSKI" },
        price: { amount: 5000, currency: "THB", hasPrice: true },
        packages: [
          {
            id: "js-1100",
            name: "Yamaha 1100cc",
            durationMinutes: 240,
            minPax: 1,
            maxCapacity: 2,
            sellingPrice: 5000,
            currency: "THB",
            isActive: true,
            sortOrder: 0,
          },
          {
            id: "js-1800",
            name: "Yamaha 1800cc",
            durationMinutes: 240,
            minPax: 1,
            maxCapacity: 2,
            maxWeightKg: 200,
            sellingPrice: 6500,
            currency: "THB",
            isActive: true,
            sortOrder: 1,
          },
        ],
      },
      isLoading: false,
      isError: false,
    });

    render(
      <Provider store={store}>
        <CheckoutPage />
      </Provider>
    );

    await screen.findByText("Phuket 7 Islands Jet Ski Safari");

    expect(screen.getByTestId("checkout-package-weight-js-1800")).toHaveTextContent("Maximum Weight: 200 kg");
    expect(screen.queryByTestId("checkout-package-weight-js-1100")).toBeNull();
    expect(screen.queryByText(/240 min/i)).toBeNull();
  });
});

describe("CheckoutPage Route Guard - Affiliate Exclusivity", () => {
  it("redirects regular unauthenticated visitors to sign in", () => {
    // When unauthenticated and no valid referral
    const store = createMockStore(null, true);


    render(<Provider store={store}><CheckoutPage /></Provider>);
    expect(mockReplace).toHaveBeenCalledWith(
      expect.stringContaining("/sign-in?redirect=")
    );
  });
});
