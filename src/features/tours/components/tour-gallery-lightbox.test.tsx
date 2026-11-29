import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TourGallery } from "./tour-gallery";
import { Lightbox } from "./lightbox";
import type { Tour } from "../types/tour";

const MOCK_IMAGES = [
  "https://res.cloudinary.com/demo/image/upload/v1/img1.jpg",
  "https://res.cloudinary.com/demo/image/upload/v1/img2.jpg",
  "https://res.cloudinary.com/demo/image/upload/v1/img3.jpg",
  "https://res.cloudinary.com/demo/image/upload/v1/img4.jpg",
  "https://res.cloudinary.com/demo/image/upload/v1/img5.jpg",
];

const MOCK_TOUR: Tour = {
  id: "tour-gallery-1",
  slug: "phi-phi-gallery",
  title: "Phi Phi Gallery Tour",
  description: "Test tour",
  categoryId: "cat-1",
  images: MOCK_IMAGES,
  featuredImage: MOCK_IMAGES[0],
  duration: "Full Day",
  durationCategory: "full-day",
  destination: "Phuket",
  destinationCategory: "phuket",
  tourType: "island-tours",
  price: { amount: 2000, currency: "THB", hasPrice: true },
};

describe("TourGallery & Lightbox Interaction & Preloading", () => {
  it("updates main image on thumbnail click without opening Lightbox, and opens Lightbox with selected image on main image click", () => {
    const onOpenLightbox = vi.fn();

    function Wrapper() {
      const [selected, setSelected] = React.useState(0);
      return (
        <TourGallery
          tour={MOCK_TOUR}
          selectedIndex={selected}
          onSelectIndex={setSelected}
          onImageClick={onOpenLightbox}
        />
      );
    }

    render(<Wrapper />);

    // Click thumbnail 2 -> updates main image, does NOT open lightbox
    fireEvent.click(screen.getByTestId("tour-gallery-thumb-2"));
    expect(onOpenLightbox).not.toHaveBeenCalled();
    expect(screen.getByTestId("tour-gallery-thumb-2").getAttribute("aria-pressed")).toBe("true");

    // Click main image -> opens lightbox with index 2
    fireEvent.click(screen.getByTestId("tour-gallery-main-image"));
    expect(onOpenLightbox).toHaveBeenCalledWith(2);
  });

  it("synchronizes Lightbox Prev/Next navigation with counter and active thumbnail, and preloads only immediate adjacent images", () => {
    function FullWrapper() {
      const [selected, setSelected] = React.useState(1);
      const [lightboxIdx, setLightboxIdx] = React.useState<number | undefined>(1);
      return (
        <>
          <TourGallery
            tour={MOCK_TOUR}
            selectedIndex={selected}
            onSelectIndex={setSelected}
            onImageClick={setLightboxIdx}
          />
          <Lightbox
            images={MOCK_IMAGES}
            activeIndex={lightboxIdx}
            onIndexChange={(idx) => {
              setLightboxIdx(idx);
              setSelected(idx);
            }}
            onClose={() => setLightboxIdx(undefined)}
            title={MOCK_TOUR.title}
          />
        </>
      );
    }

    render(<FullWrapper />);

    // Counter shows 2 / 5
    expect(screen.getByTestId("lightbox-counter").textContent).toBe("2 / 5");

    // Preloader mounts ONLY 2 adjacent images (next=2 and prev=0), not all 5
    const preloader = screen.getByTestId("lightbox-preloader");
    expect(preloader.querySelectorAll("img").length).toBe(2);

    // Navigate Next -> 3 / 5 and thumbnail 2 becomes active
    fireEvent.click(screen.getByLabelText("Next photo"));
    expect(screen.getByTestId("lightbox-counter").textContent).toBe("3 / 5");
    expect(screen.getByTestId("tour-gallery-thumb-2").getAttribute("aria-pressed")).toBe("true");

    // Navigate Prev -> 2 / 5 and thumbnail 1 becomes active
    fireEvent.click(screen.getByLabelText("Previous photo"));
    expect(screen.getByTestId("lightbox-counter").textContent).toBe("2 / 5");
    expect(screen.getByTestId("tour-gallery-thumb-1").getAttribute("aria-pressed")).toBe("true");
  });

  it("handles image loading error gracefully in Lightbox", () => {
    render(
      <Lightbox
        images={MOCK_IMAGES}
        activeIndex={0}
        onIndexChange={vi.fn()}
        onClose={vi.fn()}
        title={MOCK_TOUR.title}
      />
    );

    const activeImg = screen.getByAltText("Phi Phi Gallery Tour — image 1 of 5");
    fireEvent.error(activeImg);
    expect(screen.getByTestId("lightbox-image-error")).toBeTruthy();
  });
});
