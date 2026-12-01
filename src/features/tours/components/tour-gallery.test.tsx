import * as React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TourGallery } from "./tour-gallery";
import { Tour } from "../types/tour";

vi.mock("next/image", () => {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const mod = require("react");
  return {
    __esModule: true,
    default: (props: Record<string, unknown>) =>
      mod.createElement("img", {
        src: props.src,
        alt: props.alt,
        "data-testid": "gallery-img",
      }),
  };
});

function makeTour(overrides: Partial<Tour> = {}): Tour {
  return {
    id: "t1",
    slug: "t1",
    title: "Test Tour",
    description: "desc",
    categoryId: "c",
    featuredImage: "https://img/cover.jpg",
    images: [],
    duration: "Full Day",
    durationCategory: "full-day",
    destination: "Phuket",
    destinationCategory: "phuket",
    tourType: "island-tours",
    price: { amount: 120, currency: "USD", hasPrice: true },
    ...overrides,
  };
}

function makeImages(count: number): string[] {
  return Array.from({ length: count }, (_, i) => `https://img/${i + 1}.jpg`);
}

function mockScrollMetrics(
  el: HTMLElement,
  metrics: { clientWidth: number; scrollWidth: number; scrollLeft?: number }
) {
  let currentScrollLeft = metrics.scrollLeft ?? 0;

  Object.defineProperty(el, "clientWidth", {
    configurable: true,
    get: () => metrics.clientWidth,
  });
  Object.defineProperty(el, "scrollWidth", {
    configurable: true,
    get: () => metrics.scrollWidth,
  });
  Object.defineProperty(el, "scrollLeft", {
    configurable: true,
    get: () => currentScrollLeft,
    set: (val: number) => {
      currentScrollLeft = val;
    },
  });

  const scrollByMock = vi.fn((opts?: ScrollToOptions | number, y?: number) => {
    const delta = typeof opts === "number" ? opts : (opts?.left ?? 0);
    currentScrollLeft = Math.max(
      0,
      Math.min(metrics.scrollWidth - metrics.clientWidth, currentScrollLeft + delta)
    );
    fireEvent.scroll(el);
    void y;
  });

  const scrollToMock = vi.fn((opts?: ScrollToOptions | number) => {
    const target = typeof opts === "number" ? opts : (opts?.left ?? 0);
    currentScrollLeft = Math.max(
      0,
      Math.min(metrics.scrollWidth - metrics.clientWidth, target)
    );
    fireEvent.scroll(el);
  });

  el.scrollBy = scrollByMock as typeof el.scrollBy;
  el.scrollTo = scrollToMock as typeof el.scrollTo;

  return {
    scrollByMock,
    scrollToMock,
    getScrollLeft: () => currentScrollLeft,
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("TourGallery", () => {
  it("renders the cover image alone when only one image exists (no thumbnail row or arrows)", () => {
    const tour = makeTour({
      featuredImage: "https://img/only.jpg",
      images: ["https://img/only.jpg"],
    });
    const { container } = render(<TourGallery tour={tour} onImageClick={vi.fn()} />);

    expect(screen.getByTestId("tour-gallery-main-image")).toBeInTheDocument();
    expect(screen.queryByTestId("tour-gallery-thumbnails-wrapper")).toBeNull();
    expect(screen.queryByTestId("tour-gallery-prev-thumbs")).toBeNull();
    expect(screen.queryByTestId("tour-gallery-next-thumbs")).toBeNull();
    expect(container.querySelectorAll("[data-testid='gallery-img']").length).toBe(1);
  });

  it("works cleanly with 2 gallery images and hides navigation arrows when thumbnails fit", () => {
    const tour = makeTour({
      featuredImage: "https://img/1.jpg",
      images: makeImages(2),
    });
    const onImageClick = vi.fn();

    render(<TourGallery tour={tour} onImageClick={onImageClick} />);

    expect(screen.getAllByRole("button", { name: /Select photo \d+/ })).toHaveLength(2);
    expect(screen.queryByTestId("tour-gallery-prev-thumbs")).toBeNull();
    expect(screen.queryByTestId("tour-gallery-next-thumbs")).toBeNull();

    // Clicking thumbnail 2 updates main image without opening lightbox
    fireEvent.click(screen.getByTestId("tour-gallery-thumb-1"));
    expect(onImageClick).not.toHaveBeenCalled();
    expect(screen.getByTestId("tour-gallery-thumb-1")).toHaveAttribute("aria-pressed", "true");

    // Clicking main image opens lightbox at index 1
    fireEvent.click(screen.getByTestId("tour-gallery-main-image"));
    expect(onImageClick).toHaveBeenCalledWith(1);
  });

  it("hides arrows on desktop when 6 thumbnails fit, and shows arrows on mobile when 6 thumbnails overflow", () => {
    const tour = makeTour({
      featuredImage: "https://img/1.jpg",
      images: makeImages(6),
    });

    const { rerender } = render(<TourGallery tour={tour} onImageClick={vi.fn()} />);
    const scrollEl = screen.getByTestId("tour-gallery-thumbnails-scroll");

    // Desktop width (900px) fits 6 thumbnails (6 * 128 + gaps < 900)
    mockScrollMetrics(scrollEl, { clientWidth: 900, scrollWidth: 820, scrollLeft: 0 });
    fireEvent(window, new Event("resize"));
    expect(screen.queryByTestId("tour-gallery-prev-thumbs")).toBeNull();
    expect(screen.queryByTestId("tour-gallery-next-thumbs")).toBeNull();

    // Mobile width (320px) overflows 6 thumbnails
    mockScrollMetrics(scrollEl, { clientWidth: 320, scrollWidth: 560, scrollLeft: 0 });
    fireEvent(window, new Event("resize"));
    rerender(<TourGallery tour={tour} onImageClick={vi.fn()} />);

    expect(screen.getByTestId("tour-gallery-prev-thumbs")).toBeDisabled();
    expect(screen.getByTestId("tour-gallery-next-thumbs")).toBeEnabled();
  });

  it("shows overflow arrows when many thumbnails exceed container, scrolls smoothly, and disables at boundaries", () => {
    const tour = makeTour({
      featuredImage: "https://img/1.jpg",
      images: makeImages(10),
    });

    render(<TourGallery tour={tour} onImageClick={vi.fn()} />);
    const scrollEl = screen.getByTestId("tour-gallery-thumbnails-scroll");
    const { scrollByMock } = mockScrollMetrics(scrollEl, {
      clientWidth: 400,
      scrollWidth: 1360,
      scrollLeft: 0,
    });
    fireEvent(window, new Event("resize"));

    const prevBtn = screen.getByTestId("tour-gallery-prev-thumbs");
    const nextBtn = screen.getByTestId("tour-gallery-next-thumbs");

    // At start: Left disabled, Right enabled
    expect(prevBtn).toBeDisabled();
    expect(nextBtn).toBeEnabled();

    // Click Right arrow -> smooth scroll forward, Left becomes enabled
    fireEvent.click(nextBtn);
    expect(scrollByMock).toHaveBeenCalledWith(
      expect.objectContaining({ behavior: "smooth", left: expect.any(Number) })
    );
    expect(prevBtn).toBeEnabled();
    expect(nextBtn).toBeEnabled();

    // Scroll to the very end -> Right becomes disabled
    fireEvent.click(nextBtn);
    fireEvent.click(nextBtn);
    fireEvent.click(nextBtn);
    expect(nextBtn).toBeDisabled();
    expect(prevBtn).toBeEnabled();

    // Click Left arrow -> moves back from the end, Right becomes enabled again
    fireEvent.click(prevBtn);
    expect(nextBtn).toBeEnabled();
  });

  it("keeps active thumbnail visible when selecting first, middle, and last images", () => {
    const tour = makeTour({
      featuredImage: "https://img/1.jpg",
      images: makeImages(10),
    });

    function Controlled() {
      const [idx, setIdx] = React.useState(0);
      return (
        <div>
          <TourGallery
            tour={tour}
            selectedIndex={idx}
            onSelectIndex={setIdx}
            onImageClick={vi.fn()}
          />
          <button type="button" onClick={() => setIdx(5)}>
            Go middle
          </button>
          <button type="button" onClick={() => setIdx(9)}>
            Go last
          </button>
          <button type="button" onClick={() => setIdx(0)}>
            Go first
          </button>
        </div>
      );
    }

    render(<Controlled />);
    const scrollEl = screen.getByTestId("tour-gallery-thumbnails-scroll");
    const { scrollToMock } = mockScrollMetrics(scrollEl, {
      clientWidth: 400,
      scrollWidth: 1360,
      scrollLeft: 0,
    });

    vi.spyOn(scrollEl, "getBoundingClientRect").mockImplementation(() => ({
      left: 0,
      right: 400,
      top: 300,
      bottom: 400,
      width: 400,
      height: 100,
      x: 0,
      y: 300,
      toJSON: () => ({}),
    }));

    const lastThumb = screen.getByTestId("tour-gallery-thumb-9");
    vi.spyOn(lastThumb, "getBoundingClientRect").mockImplementation(() => ({
      left: 1200,
      right: 1328,
      top: 306,
      bottom: 394,
      width: 128,
      height: 88,
      x: 1200,
      y: 306,
      toJSON: () => ({}),
    }));

    fireEvent.click(screen.getByText("Go last"));
    expect(screen.getByTestId("tour-gallery-thumb-9")).toHaveAttribute("aria-pressed", "true");
    expect(scrollToMock).toHaveBeenCalledWith(
      expect.objectContaining({ behavior: "smooth" })
    );

    const firstThumb = screen.getByTestId("tour-gallery-thumb-0");
    vi.spyOn(firstThumb, "getBoundingClientRect").mockImplementation(() => ({
      left: -800,
      right: -672,
      top: 306,
      bottom: 394,
      width: 128,
      height: 88,
      x: -800,
      y: 306,
      toJSON: () => ({}),
    }));

    fireEvent.click(screen.getByText("Go first"));
    expect(screen.getByTestId("tour-gallery-thumb-0")).toHaveAttribute("aria-pressed", "true");
    expect(scrollToMock).toHaveBeenCalledTimes(2);

    const middleThumb = screen.getByTestId("tour-gallery-thumb-5");
    vi.spyOn(middleThumb, "getBoundingClientRect").mockImplementation(() => ({
      left: 500,
      right: 628,
      top: 306,
      bottom: 394,
      width: 128,
      height: 88,
      x: 500,
      y: 306,
      toJSON: () => ({}),
    }));
    fireEvent.click(screen.getByText("Go middle"));
    expect(screen.getByTestId("tour-gallery-thumb-5")).toHaveAttribute("aria-pressed", "true");
  });

  it("supports mouse wheel horizontal scrolling when thumbnails overflow", () => {
    const tour = makeTour({
      featuredImage: "https://img/1.jpg",
      images: makeImages(8),
    });

    render(<TourGallery tour={tour} onImageClick={vi.fn()} />);
    const scrollEl = screen.getByTestId("tour-gallery-thumbnails-scroll");
    const { getScrollLeft } = mockScrollMetrics(scrollEl, {
      clientWidth: 400,
      scrollWidth: 1100,
      scrollLeft: 0,
    });
    fireEvent(window, new Event("resize"));

    fireEvent.wheel(scrollEl, { deltaY: 120, deltaX: 0 });
    expect(getScrollLeft()).toBe(120);
  });

  it("separates the thumbnail row vertically from the main cover image with no negative margins or border overlap", () => {
    const tour = makeTour({
      featuredImage: "https://img/1.jpg",
      images: makeImages(4),
    });

    render(<TourGallery tour={tour} onImageClick={vi.fn()} />);
    const cover = screen.getByTestId("tour-gallery-main-image");
    const wrapper = screen.getByTestId("tour-gallery-thumbnails-wrapper");
    const scrollEl = screen.getByTestId("tour-gallery-thumbnails-scroll");
    const firstThumb = screen.getByTestId("tour-gallery-thumb-0");

    // Wrapper has explicit top margin (mt-3) and no negative horizontal margins
    expect(wrapper.className).toContain("mt-3");
    expect(wrapper.className).not.toContain("-mx-");
    expect(scrollEl.className).not.toContain("-mx-");
    // Scroll container has vertical padding so ring-2 ring-offset-1 is never clipped or overlapping
    expect(scrollEl.className).toContain("py-1.5");
    expect(scrollEl.className).toContain("px-1.5");

    const coverRect = cover.getBoundingClientRect();
    const thumbRect = firstThumb.getBoundingClientRect();
    expect(thumbRect.top).toBeGreaterThanOrEqual(coverRect.bottom);
  });
});
